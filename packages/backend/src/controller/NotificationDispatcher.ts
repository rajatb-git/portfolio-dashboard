import moment from 'moment';
import type { IAlert } from '../models/AlertModel';
import type { IIPO } from '../models/IPOModel';
import { getNotificationConfig } from '../models/NotificationConfigModel';
import {
  NotificationHistoryDBModel,
  type NotificationKind,
  recordNotification,
} from '../models/NotificationHistoryModel';
import { getQuietHoursConfig } from '../models/QuietHoursConfigModel';
import { logger } from '../utils/winston';
import { mqttPublisher } from './MqttPublisher';
import { configurePush, hasPushDevices, pushIfOn } from './PushSender';
import { quietHoursService } from './QuietHoursService';

const LABEL = 'NotificationDispatcher';

const signedPct = (n: number): string => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`;

const compactUsd = (n: number): string => {
  if (Math.abs(n) >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (Math.abs(n) >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  return `$${n}`;
};

export type MoveAlertPayload = {
  // 'threshold' — the day change crossed a configured level.
  // 'spike' — the price moved sharply inside a short rolling window.
  kind: 'threshold' | 'spike';
  scope: 'holding' | 'portfolio';
  symbol?: string;
  percentChange: number;
  thresholdPercent: number;
  windowMinutes?: number;
  windowChange?: number;
  title: string;
  message: string;
};

export type NewsAlertPayload = {
  // The holding the story is about, or null for a broad-market headline.
  symbol: string | null;
  headline: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
  breaking: boolean;
  matchedKeywords: string[];
  title: string;
  message: string;
};

export type IpoReminderPayload = {
  symbol: string;
  name: string;
  date: string;
  title: string;
  message: string;
};

export type IpoAnnouncementPayload = {
  symbol: string;
  name: string;
  date: string;
  exchange: string;
  numberOfShares: number;
  price: string;
  totalSharesValue: number;
  status: string;
  title: string;
  message: string;
};

export type AlertNotificationPayload = {
  symbol: string;
  type: 'stock' | 'crypto';
  direction: 'above' | 'below';
  targetPrice: number;
  price: number;
  triggeredAt: string;
  title: string;
  message: string;
};

// Only public market data — never holdings, quantities, P&L, or portfolio value.
// A cost-basis alert names the condition without quoting the basis itself, so the
// payload still carries nothing about the size or cost of the position.
export function buildAlertPayload(alert: IAlert, price: number, description?: string): AlertNotificationPayload {
  const condition = description ?? `target ${alert.direction} ${alert.targetPrice}`;
  return {
    symbol: alert.symbol,
    type: alert.type,
    direction: alert.direction,
    targetPrice: alert.targetPrice,
    price,
    triggeredAt: alert.triggeredAt || new Date().toISOString(),
    title: `${alert.symbol} alert triggered`,
    message: `${alert.symbol} is at ${price} (${condition}).`,
  };
}

// Portfolio-scope payloads carry the user's own day P&L% — sent only to the
// user's own notification channels (their MQTT broker, or their devices by
// encrypted Web Push), never to any external AI provider, so the AI
// data-privacy rule is not in play here.
export function buildMoveAlertPayload(
  scope: 'holding' | 'portfolio',
  percentChange: number,
  thresholdPercent: number,
  symbol?: string
): MoveAlertPayload {
  const pct = signedPct(percentChange);
  const subject = scope === 'portfolio' ? 'Portfolio' : (symbol as string);
  return {
    kind: 'threshold',
    scope,
    ...(symbol ? { symbol } : {}),
    percentChange,
    thresholdPercent,
    title: `${subject} moved ${pct} today`,
    message: `${subject} is ${pct} today — past your ${thresholdPercent}% move alert threshold.`,
  };
}

// Velocity alert: how far the price ran inside a short window, which a day-change
// threshold alone misses (a symbol can round-trip 4% and end the day flat).
export function buildSpikeAlertPayload(
  symbol: string,
  windowChange: number,
  windowMinutes: number,
  dayPercentChange: number,
  spikePercent: number,
  extendedSession: 'pre-market' | 'post-market' | null = null
): MoveAlertPayload {
  const direction = windowChange >= 0 ? 'jumped' : 'dropped';
  const context = extendedSession
    ? `${signedPct(dayPercentChange)} ${extendedSession} vs last close`
    : `${signedPct(dayPercentChange)} on the day`;
  return {
    kind: 'spike',
    scope: 'holding',
    symbol,
    percentChange: dayPercentChange,
    thresholdPercent: spikePercent,
    windowMinutes,
    windowChange,
    title: `${symbol} ${direction} ${signedPct(windowChange)} in ${windowMinutes}m`,
    message: `${symbol} ${direction} ${signedPct(windowChange)} over the last ${windowMinutes} minutes (${context}).`,
  };
}

// Public news only — headline, summary, source, link. No holdings, quantities,
// cost basis, or P&L travel with a news alert.
export function buildNewsAlertPayload(article: {
  symbol: string | null;
  headline: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
  breaking: boolean;
  matchedKeywords: string[];
}): NewsAlertPayload {
  const subject = article.symbol ? `${article.symbol}` : 'Markets';
  const prefix = article.breaking ? 'Breaking' : 'News';
  return {
    ...article,
    title: `${prefix} · ${subject}`,
    message: article.headline,
  };
}

// Pure public IPO calendar data — no personal position data involved.
export function buildIpoReminderPayload(symbol: string, name: string, date: string): IpoReminderPayload {
  const dateLabel = moment(date).format('MMMM D, YYYY');
  return {
    symbol,
    name,
    date,
    title: `${symbol} IPO reminder`,
    message: `${name} (${symbol}) is expected to IPO on ${dateLabel}.`,
  };
}

// Pure public IPO calendar data — no personal position data involved.
export function buildIpoAnnouncementPayload(ipo: IIPO): IpoAnnouncementPayload {
  const dateLabel = moment(ipo.date).format('MMMM D, YYYY');
  const priceLabel = ipo.price ? `at ${ipo.price}` : 'at an undisclosed price';
  return {
    symbol: ipo.symbol,
    name: ipo.name,
    date: ipo.date,
    exchange: ipo.exchange,
    numberOfShares: ipo.numberOfShares,
    price: ipo.price,
    totalSharesValue: ipo.totalSharesValue,
    status: ipo.status,
    title: `New IPO announced: ${ipo.name} (${ipo.symbol})`,
    message: `${ipo.name} (${ipo.symbol}) is expected to list on ${ipo.exchange || 'an exchange'} on ${dateLabel} ${priceLabel}.`,
  };
}

export type EarningsPayload = {
  symbol: string;
  name: string;
  date: string;
  hour: string | null;
  epsEstimate: number | null;
  title: string;
  message: string;
};

export type EarningsResultPayload = {
  symbol: string;
  name: string;
  date: string;
  epsActual: number | null;
  epsEstimate: number | null;
  revenueActual: number | null;
  revenueEstimate: number | null;
  surprisePercent: number | null;
  title: string;
  message: string;
};

export type DividendPayload = {
  symbol: string;
  name: string;
  event: 'ex_dividend' | 'payment';
  date: string;
  amountPerShare: number;
  expectedAmount: number;
  title: string;
  message: string;
};

// Earnings dates and EPS estimates are public company data; the expected payment
// on a dividend is derived from the user's own share count, so like the move and
// summary payloads it goes only to the user's own notification channels — never
// to an external AI provider.
export function buildEarningsPayload(
  symbol: string,
  name: string,
  date: string,
  hour: string | null,
  epsEstimate: number | null,
  daysAway: number
): EarningsPayload {
  const when = daysAway === 0 ? 'today' : daysAway === 1 ? 'tomorrow' : `in ${daysAway} days`;
  const slot = hour === 'bmo' ? 'before the open' : hour === 'amc' ? 'after the close' : '';
  const estimate = epsEstimate !== null ? ` Consensus EPS ${epsEstimate}.` : '';
  return {
    symbol,
    name,
    date,
    hour,
    epsEstimate,
    title: `${symbol} reports ${when}`,
    message: `${name} (${symbol}) reports earnings ${when}${slot ? ` ${slot}` : ''} on ${date}.${estimate}`,
  };
}

export function buildEarningsResultPayload(
  symbol: string,
  name: string,
  date: string,
  epsActual: number | null,
  epsEstimate: number | null,
  surprisePercent: number | null,
  revenueActual: number | null = null,
  revenueEstimate: number | null = null
): EarningsResultPayload {
  const verdict =
    epsActual !== null && epsEstimate !== null ? (epsActual >= epsEstimate ? 'beat' : 'missed') : 'reported';
  const eps =
    epsActual !== null && epsEstimate !== null
      ? ` EPS ${epsActual} vs ${epsEstimate} estimate${
          surprisePercent !== null ? ` (${surprisePercent >= 0 ? '+' : ''}${surprisePercent.toFixed(1)}%)` : ''
        }.`
      : epsActual !== null
        ? ` EPS ${epsActual}.`
        : '';
  const revenue =
    revenueActual !== null
      ? ` Revenue ${compactUsd(revenueActual)}${
          revenueEstimate !== null ? ` vs ${compactUsd(revenueEstimate)} expected` : ''
        }.`
      : '';
  // The numbers belong in the title too: a phone notification shows that line
  // and nothing else until it is opened.
  const headline =
    epsActual !== null && epsEstimate !== null
      ? `${symbol} ${verdict} — EPS ${epsActual} vs ${epsEstimate}`
      : `${symbol} ${verdict} on earnings`;

  return {
    symbol,
    name,
    date,
    epsActual,
    epsEstimate,
    revenueActual,
    revenueEstimate,
    surprisePercent,
    title: headline,
    message: `${name} (${symbol}) ${verdict} for the quarter reported ${date}.${eps}${revenue}`,
  };
}

export function buildDividendPayload(
  symbol: string,
  name: string,
  event: 'ex_dividend' | 'payment',
  date: string,
  amountPerShare: number,
  expectedAmount: number
): DividendPayload {
  const money = `$${expectedAmount.toFixed(2)}`;
  return {
    symbol,
    name,
    event,
    date,
    amountPerShare,
    expectedAmount,
    title: event === 'ex_dividend' ? `${symbol} goes ex-dividend ${date}` : `${symbol} pays ${money} on ${date}`,
    message:
      event === 'ex_dividend'
        ? `${name} (${symbol}) goes ex-dividend on ${date} at $${amountPerShare} per share — you would receive about ${money}.`
        : `${name} (${symbol}) pays $${amountPerShare} per share on ${date} — about ${money} to you.`,
  };
}

export async function configureFromSaved(): Promise<void> {
  try {
    const config = await getNotificationConfig();
    mqttPublisher.configure(config.mqtt);
    configurePush(config.push.enabled);
    const quiet = await getQuietHoursConfig();
    quietHoursService.configure(quiet, config.mqtt.topic);
    quietHoursService.start();
  } catch (err: any) {
    logger.log({ level: 'error', label: LABEL, message: `Failed to configure: ${err.message}` });
  }
}

// A notification goes out when MQTT is on or when the phone is on with a device registered.
export async function isChannelEnabled(): Promise<boolean> {
  if (mqttPublisher.isEnabled()) return true;
  try {
    return await hasPushDevices();
  } catch (err: any) {
    logger.log({ level: 'error', label: LABEL, message: `Failed to read push devices: ${err.message}` });
    return false;
  }
}

// Per channel: undefined when it isn't in use, otherwise whether it got the notification.
type Delivery = { ok: boolean; mqtt?: boolean; push?: boolean };

type DeliverInput = {
  kind: NotificationKind;
  symbol?: string;
  title: string;
  message: string;
  payload: object;
  topic?: string;
  // Magnitude of the move behind this notification, when there is one. Quiet
  // hours measures its critical override against it.
  severityPercent?: number;
};

// The single point every notification passes through: quiet-hours gating, the
// send to each channel, and the history record. Never throws — delivery problems
// are logged and reported through `ok`, which is true when any channel got it so
// services that retry undelivered items don't repeat it on the channel that worked.
async function deliver(input: DeliverInput): Promise<Delivery> {
  const { kind, symbol = '', title, message, payload, topic, severityPercent } = input;
  const resolvedTopic = topic ?? '';

  // Without a channel nothing is sent, but the history still shows what fired.
  // Services that retry undelivered items ask again every cycle, so the same
  // notification is recorded once rather than on every retry.
  if (!(await isChannelEnabled())) {
    if (!(await hasNoChannelRecord(kind, symbol, title))) {
      await safeRecord({
        kind,
        symbol,
        title,
        message,
        topic: resolvedTopic,
        delivered: false,
        suppressed: false,
        noChannel: true,
      });
    }
    return { ok: false };
  }

  const gate = quietHoursService.gate(kind, severityPercent);

  // Held or dropped, quiet hours has dealt with it, so this reports true: the
  // services that retry undelivered items would otherwise offer the same item
  // every cycle, and each offer would be held again and counted in the digest.
  if (gate !== 'send') {
    if (gate === 'hold') {
      await quietHoursService.hold({ kind, symbol, title, message, topic: resolvedTopic });
    }
    logger.log({
      level: 'info',
      label: LABEL,
      message: `Quiet hours ${gate === 'hold' ? 'held' : 'dropped'} ${kind} notification${symbol ? ` for ${symbol}` : ''}`,
    });
    await safeRecord({ kind, symbol, title, message, topic: resolvedTopic, delivered: false, suppressed: true });
    return { ok: true };
  }

  const [mqtt, push] = await Promise.all([
    mqttPublisher.isEnabled()
      ? mqttPublisher.publish(JSON.stringify(payload), topic).catch((err) => {
          logger.log({ level: 'error', label: LABEL, message: `${kind} MQTT publish failed: ${err.message}` });
          return false;
        })
      : undefined,
    pushIfOn({ title, message, kind, url: tapUrl(kind, symbol, payload) }),
  ]);
  const ok = mqtt === true || push === true;
  logger.log({
    level: ok ? 'info' : 'warn',
    label: LABEL,
    message: `${ok ? 'Dispatched' : 'Failed to dispatch'} ${kind} notification${symbol ? ` for ${symbol}` : ''} (mqtt: ${mqtt ?? 'off'}, phone: ${push ?? 'off'})`,
  });

  await safeRecord({
    kind,
    symbol,
    title,
    message,
    topic: resolvedTopic,
    delivered: ok,
    suppressed: false,
    mqtt,
    push,
  });
  return { ok, mqtt, push };
}

// Where tapping the phone notification goes: news opens its article, anything
// about one symbol opens that symbol, and the rest opens the history.
function tapUrl(kind: NotificationKind, symbol: string, payload: object): string {
  const articleUrl = kind === 'news' ? (payload as NewsAlertPayload).url : '';
  if (/^https?:\/\//i.test(articleUrl)) return articleUrl;
  if (kind === 'ipo_reminder' || kind === 'ipo_announcement') {
    return symbol ? `/ipo-calendar/${encodeURIComponent(symbol)}` : '/ipo-calendar';
  }
  if (kind === 'summary') return '/today';
  if (kind === 'move' && !symbol) return '/dashboard';
  if (kind === 'test' || !symbol) return '/notifications';
  return `/research?searchText=${encodeURIComponent(symbol)}`;
}

async function hasNoChannelRecord(kind: NotificationKind, symbol: string, title: string): Promise<boolean> {
  try {
    const model = await NotificationHistoryDBModel().initialize();
    return model
      .getAllRecords()
      .some((r) => r.noChannel && r.kind === kind && r.symbol === symbol && r.title === title);
  } catch {
    return false;
  }
}

// History is a convenience, never a reason to fail a delivery.
async function safeRecord(entry: Parameters<typeof recordNotification>[0]): Promise<void> {
  try {
    await recordNotification(entry);
  } catch (err: any) {
    logger.log({ level: 'error', label: LABEL, message: `Failed to record notification: ${err.message}` });
  }
}

export async function dispatchAlertTriggered(alert: IAlert, price: number, description?: string): Promise<boolean> {
  const payload = buildAlertPayload(alert, price, description);
  const result = await deliver({
    kind: 'alert',
    symbol: payload.symbol,
    title: payload.title,
    message: payload.message,
    payload,
  });
  return result.ok;
}

export async function dispatchMoveAlert(payload: MoveAlertPayload): Promise<boolean> {
  const result = await deliver({
    kind: payload.kind === 'spike' ? 'spike' : 'move',
    symbol: payload.symbol ?? '',
    title: payload.title,
    message: payload.message,
    payload,
    severityPercent: payload.kind === 'spike' ? payload.windowChange : payload.percentChange,
  });
  return result.ok;
}

export async function dispatchNewsAlert(payload: NewsAlertPayload, topic?: string): Promise<boolean> {
  const result = await deliver({
    kind: 'news',
    symbol: payload.symbol ?? '',
    title: payload.title,
    message: payload.message,
    payload,
    topic,
  });
  return result.ok;
}

export async function dispatchIpoReminder(payload: IpoReminderPayload): Promise<boolean> {
  const result = await deliver({
    kind: 'ipo_reminder',
    symbol: payload.symbol,
    title: payload.title,
    message: payload.message,
    payload,
  });
  return result.ok;
}

export async function dispatchIpoAnnouncement(payload: IpoAnnouncementPayload, topic?: string): Promise<boolean> {
  const result = await deliver({
    kind: 'ipo_announcement',
    symbol: payload.symbol,
    title: payload.title,
    message: payload.message,
    payload,
    topic,
  });
  return result.ok;
}

export async function dispatchEarnings(payload: EarningsPayload, topic?: string): Promise<boolean> {
  const result = await deliver({
    kind: 'earnings',
    symbol: payload.symbol,
    title: payload.title,
    message: payload.message,
    payload,
    topic,
  });
  return result.ok;
}

export async function dispatchEarningsResult(payload: EarningsResultPayload, topic?: string): Promise<boolean> {
  const result = await deliver({
    kind: 'earnings_result',
    symbol: payload.symbol,
    title: payload.title,
    message: payload.message,
    payload,
    topic,
    severityPercent: payload.surprisePercent ?? undefined,
  });
  return result.ok;
}

export async function dispatchDividend(payload: DividendPayload, topic?: string): Promise<boolean> {
  const result = await deliver({
    kind: 'dividend',
    symbol: payload.symbol,
    title: payload.title,
    message: payload.message,
    payload,
    topic,
  });
  return result.ok;
}

// Scheduled summaries fire at times the user chose, so they bypass quiet hours;
// routing them through deliver() still puts them in the history.
export async function dispatchSummary(
  title: string,
  message: string,
  payload: object,
  topic: string
): Promise<boolean> {
  const result = await deliver({ kind: 'summary', title, message, payload, topic });
  return result.ok;
}

type ChannelTest = { enabled: boolean; ok: boolean; error?: string };
export type TestResult = { mqtt: ChannelTest; push: ChannelTest };

const channelTest = (sent: boolean | undefined, error: string): ChannelTest =>
  sent === undefined ? { enabled: false, ok: false } : { enabled: true, ok: sent, error: sent ? undefined : error };

export async function sendTestNotification(): Promise<TestResult> {
  const sample: AlertNotificationPayload = {
    symbol: 'TEST',
    type: 'stock',
    direction: 'above',
    targetPrice: 100,
    price: 123.45,
    triggeredAt: new Date().toISOString(),
    title: 'Portfolio Dashboard test',
    message: 'This is a test notification from Portfolio Dashboard.',
  };
  const result = await deliver({
    kind: 'test',
    symbol: sample.symbol,
    title: sample.title,
    message: sample.message,
    payload: sample,
  });
  return {
    mqtt: channelTest(result.mqtt, 'Publish failed or timed out — check broker URL/credentials'),
    push: channelTest(result.push, 'No device accepted it — check Logs'),
  };
}
