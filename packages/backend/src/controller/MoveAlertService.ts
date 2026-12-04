import { getJobState, setJobState } from '../models/JobRunStateModel';
import { DEFAULT_MOVE_ALERT_CONFIG, type IMoveAlertConfig } from '../models/MoveAlertConfigModel';
import { etDateAndMinutes, isStockMarketOpen, mostRecentTradingDay } from '../utils/marketCalendar';
import { PersistentInterval } from '../utils/PersistentInterval';
import { logger } from '../utils/winston';
import { buildDailyRecap, type HoldingMovement } from './DailyRecapController';
import {
  buildMoveAlertPayload,
  buildSpikeAlertPayload,
  dispatchMoveAlert,
  type MoveAlertPayload,
} from './NotificationDispatcher';

const LABEL = 'MoveAlertService';

const LEVEL_KEY_PREFIX = 'move_alert_level_';
// Renamed when samples switched from day-% to price, so tracks persisted in the
// old shape are never compared against the new one.
const OBSERVATIONS_KEY = 'move_alert_price_observations';

// One rolling price track per symbol: the ET date it belongs to, the
// [epochMs, livePrice] samples inside the spike window, and the epochMs of the
// last spike fired (its cooldown).
type SymbolTrack = { d: string; pts: [number, number][]; cd: number };
type Observations = Record<string, SymbolTrack>;

// Which asset classes are live right now. Crypto never stops trading, and a stock
// move that landed at the close still deserves to reach the user afterwards, so
// neither is tied to the equity session being open.
type EvalScope = { stocks: boolean; crypto: boolean };

// The session a move belongs to. A stock's day change keeps showing the last
// regular session until the next one opens, so its levels roll with the trading
// day: a calendar rollover at midnight (or over a weekend) would re-announce the
// previous session's move overnight. Crypto's change is a rolling 24h figure, so
// it keeps the ET calendar day.
const sessionDate = (crypto: boolean): string => (crypto ? etDateAndMinutes().dateStr : mostRecentTradingDay());

class MoveAlertService {
  private readonly scheduler = new PersistentInterval('move_alert');
  private config: IMoveAlertConfig = DEFAULT_MOVE_ALERT_CONFIG;
  private running = false;

  private evalScope(): EvalScope {
    if (isStockMarketOpen()) return { stocks: true, crypto: true };
    return { stocks: this.config.includeAfterHours, crypto: this.config.cryptoAlwaysOn };
  }

  // The move size last announced for this key in `date`'s session, or 0 if none.
  // The stored date stamp makes the level reset itself when the session rolls.
  private async getNotifiedLevel(key: string, date: string): Promise<number> {
    try {
      const raw = await getJobState(`${LEVEL_KEY_PREFIX}${key}`);
      if (!raw) return 0;
      const [stored, level] = raw.split(':');
      return stored === date ? Number(level) || 0 : 0;
    } catch {
      return 0;
    }
  }

  private async setNotifiedLevel(key: string, date: string, level: number): Promise<void> {
    try {
      await setJobState(`${LEVEL_KEY_PREFIX}${key}`, `${date}:${level}`);
    } catch (err: any) {
      logger.log({ level: 'error', label: LABEL, message: `Failed to persist level for ${key}: ${err.message}` });
    }
  }

  // The highest escalation rung a move of `percentChange` has reached, or null if
  // it is still under the base threshold. With no escalation step configured the
  // only rung is the threshold itself, which is the once-per-day behaviour.
  private levelFor(percentChange: number): number | null {
    const { thresholdPercent, escalationStepPercent } = this.config;
    const magnitude = Math.abs(percentChange);
    if (magnitude < thresholdPercent) return null;
    if (escalationStepPercent <= 0) return thresholdPercent;
    const rungs = Math.floor((magnitude - thresholdPercent) / escalationStepPercent);
    return +(thresholdPercent + rungs * escalationStepPercent).toFixed(2);
  }

  // Announce a move once per rung per direction, so a position sliding from -5%
  // to -8% to -11% reports each leg instead of going quiet after the first.
  private async checkThreshold(
    scope: 'holding' | 'portfolio',
    percentChange: number,
    crypto: boolean,
    symbol?: string
  ): Promise<void> {
    const level = this.levelFor(percentChange);
    if (level === null) return;

    const key = `${symbol ?? 'portfolio'}:${percentChange >= 0 ? 'up' : 'down'}`;
    const date = sessionDate(crypto);
    if (level <= (await this.getNotifiedLevel(key, date))) return;

    await this.setNotifiedLevel(key, date, level);
    const payload = buildMoveAlertPayload(scope, percentChange, this.config.thresholdPercent, symbol);
    logger.log({ level: 'info', label: LABEL, message: `MOVE ALERT — ${payload.message}` });
    void dispatchMoveAlert(payload);
  }

  // Compare each holding's live price against the oldest sample still inside the
  // spike window. Sampling the day-% instead produced phantom spikes in pre-market,
  // where it flips between yesterday's regular move and the pre-market print's move
  // depending on which source answered. A holding with no live print for the
  // current session is not sampled at all rather than sampled at a stale close.
  private checkSpikes(holdings: HoldingMovement[], observations: Observations): MoveAlertPayload[] {
    const { spikePercent, spikeWindowMinutes } = this.config;
    if (spikePercent <= 0 || spikeWindowMinutes <= 0) return [];

    const now = Date.now();
    const windowMs = spikeWindowMinutes * 60 * 1000;
    const { dateStr } = etDateAndMinutes();
    const fired: MoveAlertPayload[] = [];

    for (const holding of holdings) {
      const { live } = holding;
      if (!live || live.price <= 0) continue;

      const existing = observations[holding.symbol];
      const track: SymbolTrack = existing && existing.d === dateStr ? existing : { d: dateStr, pts: [], cd: 0 };

      track.pts = track.pts.filter(([t]) => now - t <= windowMs);
      track.pts.push([now, live.price]);
      observations[holding.symbol] = track;

      if (track.pts.length < 2) continue;
      if (now - track.cd < windowMs) continue;

      const [, oldestPrice] = track.pts[0];
      const windowChange = +(((live.price - oldestPrice) / oldestPrice) * 100).toFixed(2);
      if (Math.abs(windowChange) < spikePercent) continue;

      track.cd = now;
      // Restart the window from here so the same run isn't re-reported as the
      // buffer refills.
      track.pts = [[now, live.price]];
      fired.push(
        buildSpikeAlertPayload(
          holding.symbol,
          windowChange,
          spikeWindowMinutes,
          live.percentChange,
          spikePercent,
          live.extendedSession
        )
      );
    }

    return fired;
  }

  private async loadObservations(): Promise<Observations> {
    try {
      const raw = await getJobState(OBSERVATIONS_KEY);
      return raw ? (JSON.parse(raw) as Observations) : {};
    } catch {
      return {};
    }
  }

  private async saveObservations(observations: Observations): Promise<void> {
    try {
      await setJobState(OBSERVATIONS_KEY, JSON.stringify(observations));
    } catch (err: any) {
      logger.log({ level: 'error', label: LABEL, message: `Failed to persist observations: ${err.message}` });
    }
  }

  async runCheck(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const scope = this.evalScope();
      if (!scope.stocks && !scope.crypto) return;

      const recap = await buildDailyRecap({ waitForPendingMs: 30_000 });
      const eligible = recap.holdings.filter((h) => (h.type === 'crypto' ? scope.crypto : scope.stocks));

      // The portfolio total is priced off the equity session's previous close, so
      // it is only meaningful while stocks are in scope.
      if (scope.stocks) {
        await this.checkThreshold('portfolio', recap.totalDayGLPercent, false);
      }

      for (const holding of eligible) {
        await this.checkThreshold('holding', holding.percentChange, holding.type === 'crypto', holding.symbol);
      }

      const observations = await this.loadObservations();
      const spikes = this.checkSpikes(eligible, observations);
      await this.saveObservations(observations);

      for (const payload of spikes) {
        logger.log({ level: 'info', label: LABEL, message: `SPIKE ALERT — ${payload.message}` });
        void dispatchMoveAlert(payload);
      }
    } catch (err: any) {
      logger.log({ level: 'error', label: LABEL, message: err.message });
    } finally {
      this.running = false;
    }
  }

  start(config: IMoveAlertConfig): void {
    this.stop();
    this.config = config;
    if (!config.enabled) {
      logger.log({ level: 'info', label: LABEL, message: 'Disabled' });
      return;
    }

    const intervalMs = Math.max(1, config.intervalMinutes) * 60 * 1000;
    void this.scheduler.start(intervalMs, () => this.runCheck());

    const escalation =
      config.escalationStepPercent > 0 ? `escalating every ${config.escalationStepPercent}%` : 'once per day';
    const spike = config.spikePercent > 0 ? `${config.spikePercent}%/${config.spikeWindowMinutes}m` : 'off';
    logger.log({
      level: 'info',
      label: LABEL,
      message: `Started — interval: ${config.intervalMinutes} min, threshold: ${config.thresholdPercent}% (${escalation}), spike: ${spike}, crypto 24/7: ${config.cryptoAlwaysOn}, after hours: ${config.includeAfterHours}`,
    });
  }

  stop(): void {
    this.scheduler.stop();
    logger.log({ level: 'info', label: LABEL, message: 'Stopped' });
  }

  reconfigure(config: IMoveAlertConfig): void {
    this.start(config);
  }
}

export const moveAlertService = new MoveAlertService();
