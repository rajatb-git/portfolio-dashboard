import {
  Box,
  Card,
  Divider,
  Grid,
  IconButton,
  Link,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import moment from 'moment';
import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

import apis from '@/api';
import type { DailyRecap, HoldingMovement, PortfolioBrief } from '@/api/dashboard';
import type { MarketMover, MarketMovers } from '@/api/live';
import { Iconify } from '@/components/Iconify';
import { FONT_SIZE, FONT_STACK, FONT_STACK_DISPLAY, MOTION } from '@/components/ThemeRegistry/tokens';
import AnimatedNumber from '@/components/ui/AnimatedNumber';
import { useSentiment } from '@/components/ui/useSentiment';
import Delta from '@/components/ui/Delta';
import MarketNewsCard from '@/components/Today/MarketNewsCard';
import PortfolioBriefCard from '@/components/Today/PortfolioBriefCard';
import SessionMovementCard from '@/components/Today/SessionMovementCard';
import Panel from '@/components/ui/Panel';
import StateView from '@/components/ui/StateView';
import ToolbarButton from '@/components/ui/ToolbarButton';
import { fnCurrency, fnShortenCurrency } from '@/utils/formatNumber';

const fmtPct = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
const fmtSignedCurrency = (v: number) => `${v < 0 ? '-' : '+'}${fnCurrency(Math.abs(v))}`;
// Market movers are often sub-$1 penny names; keep precision instead of rounding to cents.
const fmtMoverPrice = (v: number) => (v >= 1 ? fnCurrency(v) : `$${v.toPrecision(2)}`);

function SectionCard({
  title,
  icon,
  iconColor,
  action,
  children,
}: {
  title: string;
  icon: string;
  iconColor: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Panel
      title={title}
      icon={icon}
      actions={action}
      flush
      dense
      sx={{ width: '100%', height: '100%' }}
      bodySx={{ '& > *': { minWidth: 0 }, '& .MuiSvgIcon-root': { color: iconColor } }}
    >
      {children}
    </Panel>
  );
}

function MarketMoverRow({ m, rank, onOpen }: { m: MarketMover; rank: number; onOpen: (symbol: string) => void }) {
  return (
    <Stack
      direction="row"
      spacing={1}
      onClick={() => onOpen(m.symbol)}
      sx={{
        alignItems: 'center',
        justifyContent: 'space-between',
        px: 2,
        py: 1,
        cursor: 'pointer',
        '&:hover': { bgcolor: 'action.hover' },
      }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', minWidth: 0, pr: 1 }}>
        <Typography
          data-numeric=""
          sx={{ fontSize: FONT_SIZE.micro, fontWeight: 800, color: 'text.disabled', minWidth: 16 }}
        >
          {rank}
        </Typography>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: FONT_SIZE.sm, fontWeight: 700 }}>{m.symbol}</Typography>
          <Typography noWrap sx={{ fontSize: FONT_SIZE.micro, color: 'text.disabled', maxWidth: 180 }}>
            {m.name}
          </Typography>
          {m.marketCap > 0 && (
            <Typography sx={{ fontSize: FONT_SIZE.micro, color: 'text.disabled' }}>
              {fnShortenCurrency(m.marketCap)} cap
            </Typography>
          )}
        </Box>
      </Stack>
      <Stack sx={{ alignItems: 'flex-end', flexShrink: 0 }}>
        <Typography data-numeric="" sx={{ fontSize: FONT_SIZE.sm, fontWeight: 600 }}>
          {fmtMoverPrice(m.price)}
        </Typography>
        <Delta value={m.changePercent} display={fmtPct(m.changePercent)} size="small" />
      </Stack>
    </Stack>
  );
}

function EmptyState({ icon, text }: { icon: string; text: string }) {
  return <StateView state="empty" icon={icon} title={text} minHeight={140} />;
}

function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <Stack spacing={1} sx={{ p: 2 }} aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={`row-${rows}-${i}`} variant="rounded" height={40} />
      ))}
    </Stack>
  );
}

// Says which session is running and which one the figures below reflect. Replaces
// the old "markets are closed" notice, which asserted a stale close even while
// pre-market prices were moving on the same screen.
function SessionBanner({ recap }: { recap: DailyRecap }) {
  const theme = useTheme();
  // Re-render on a minute tick so the countdown stays honest on a tab left open.
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const closeDay = moment(recap.marketDay).format('dddd, MMMM D');
  const nextAt = moment(recap.nextSessionChange.at);
  const countdown = nextAt.isAfter(moment()) ? nextAt.fromNow() : 'shortly';
  const strong = (text: string) => (
    <Box component="span" sx={{ fontWeight: 700 }}>
      {text}
    </Box>
  );

  const copy: Record<DailyRecap['session'], { icon: string; color: string; body: React.ReactNode }> = {
    regular: {
      icon: 'mdi:bell-ring-outline',
      color: theme.palette.success.main,
      body: <>Markets are open. The figures below are live — the session closes {countdown}.</>,
    },
    'pre-market': {
      icon: 'mdi:weather-sunset-up',
      color: theme.palette.warning.main,
      body: (
        <>
          Pre-market trading is under way — the opening bell rings {countdown}. The figures below are {strong(closeDay)}
          &apos;s close; pre-market moves are shown separately above.
        </>
      ),
    },
    'post-market': {
      icon: 'mdi:weather-night',
      color: theme.palette.warning.main,
      body: (
        <>
          After-hours trading runs until{' '}
          {nextAt.toDate().toLocaleTimeString('en-US', {
            timeZone: 'America/New_York',
            hour: 'numeric',
            minute: '2-digit',
          })}{' '}
          ET. The figures below are {strong(closeDay)}&apos;s close; after-hours moves are shown separately above.
        </>
      ),
    },
    closed: {
      icon: 'mdi:calendar-clock',
      color: theme.palette.warning.main,
      body: (
        <>
          Markets are closed. The figures below reflect the last trading session — {strong(closeDay)}. Pre-market opens{' '}
          {countdown}.
        </>
      ),
    },
  };

  const { icon, color, body } = copy[recap.session];

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', maxWidth: '72ch' }}>
      <Box
        sx={{
          display: 'grid',
          placeItems: 'center',
          width: 26,
          height: 26,
          borderRadius: '8px',
          bgcolor: alpha(color, 0.14),
          flexShrink: 0,
        }}
      >
        <Iconify icon={icon} width={16} sx={{ color }} />
      </Box>
      <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary', lineHeight: 1.6 }}>{body}</Typography>
    </Stack>
  );
}

/**
 * The day in one place: what the portfolio did, what the market did, and which
 * session the numbers belong to.
 */
function TodayHero({
  recap,
  loading,
  onRefresh,
}: {
  recap: DailyRecap | null;
  loading: boolean;
  onRefresh: () => void;
}) {
  const tone = useSentiment(recap?.totalDayGL);
  const live = recap?.session === 'regular';

  return (
    <Card sx={{ position: 'relative', overflow: 'hidden' }}>
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(80% 100% at 100% 0%, ${tone.bg} 0%, transparent 65%)`,
          pointerEvents: 'none',
        }}
      />
      <Box sx={{ position: 'relative', p: { xs: 2, sm: 3 } }}>
        <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              component="h1"
              sx={{
                fontFamily: FONT_STACK_DISPLAY,
                fontSize: { xs: '1.75rem', sm: '2.25rem' },
                fontWeight: 750,
                letterSpacing: '-0.04em',
                lineHeight: 1.05,
              }}
            >
              {moment().format('dddd, MMMM D')}
            </Typography>
            <Box sx={{ mt: 1.25 }}>
              {recap ? <SessionBanner recap={recap} /> : loading ? <Skeleton width={320} /> : null}
            </Box>
          </Box>
          <ToolbarButton
            icon="tabler:refresh"
            label="Refresh today's recap"
            onClick={onRefresh}
            busy={loading}
            color="primary.main"
          />
        </Stack>

        <Box
          sx={{
            mt: { xs: 2.5, sm: 3.5 },
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) minmax(0, 1.4fr)' },
            gap: { xs: 2.5, md: 4 },
            alignItems: 'end',
          }}
        >
          <Box>
            <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
              {!recap || live
                ? 'Your portfolio today'
                : `Your portfolio at ${moment(recap.marketDay).format('dddd')}'s close`}
            </Typography>
            {recap ? (
              <>
                <AnimatedNumber
                  value={recap.totalDayGL}
                  format={fmtSignedCurrency}
                  flash={live}
                  sx={{
                    display: 'block',
                    fontFamily: FONT_STACK,
                    fontVariantNumeric: 'tabular-nums',
                    fontSize: { xs: '2.5rem', sm: '3.25rem' },
                    fontWeight: 650,
                    letterSpacing: '-0.05em',
                    lineHeight: 1.1,
                    color: tone.main,
                  }}
                />
                <Delta value={recap.totalDayGLPercent / 100} variant="chip" size="medium" />
              </>
            ) : (
              <Skeleton width={240} height={64} />
            )}
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 1.25 }}>
            {(recap?.indices ?? []).map((idx) => (
              <Box
                key={idx.symbol}
                sx={{
                  p: 1.5,
                  borderRadius: '14px',
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: (t) => (t.palette.mode === 'light' ? 'rgba(255,255,255,0.7)' : 'rgba(6,8,15,0.45)'),
                  backdropFilter: 'blur(8px)',
                }}
              >
                <Typography noWrap sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>
                  {idx.label}
                </Typography>
                <Typography data-numeric="" sx={{ fontSize: '1.0625rem', fontWeight: 600, mt: 0.25 }}>
                  {fnCurrency(idx.price)}
                </Typography>
                <Delta value={idx.percentChange / 100} size="small" />
              </Box>
            ))}
            {loading && !recap && [0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={82} />)}
          </Box>
        </Box>
      </Box>
    </Card>
  );
}

/**
 * Every holding's dollar move as a bar from a centre line: gains to the
 * right, losses to the left, biggest first. One chart answers both "what
 * helped" and "what hurt" without two lists to compare.
 */
function HoldingMoves({ holdings, onOpen }: { holdings: HoldingMovement[]; onOpen: (symbol: string) => void }) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const rows = [...holdings].sort((a, b) => b.dayGL - a.dayGL);
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.dayGL)));

  return (
    <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 1 }}>
      {rows.map((h, i) => {
        const up = h.dayGL >= 0;
        const width = mounted ? (Math.abs(h.dayGL) / max) * 100 : 0;
        return (
          <Box component="li" key={h.symbol}>
            <Box
              component="button"
              type="button"
              onClick={() => onOpen(h.symbol)}
              aria-label={`${h.symbol} ${up ? 'up' : 'down'} ${fnCurrency(Math.abs(h.dayGL))} today. Open research.`}
              sx={{
                width: '100%',
                display: 'grid',
                gridTemplateColumns: { xs: '64px 1fr 92px', sm: '88px 1fr 1fr 110px' },
                alignItems: 'center',
                gap: 1.5,
                px: 1,
                py: 0.75,
                border: 0,
                borderRadius: '10px',
                bgcolor: 'transparent',
                color: 'inherit',
                font: 'inherit',
                textAlign: 'left',
                cursor: 'pointer',
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontFamily: FONT_STACK_DISPLAY, fontWeight: 700, fontSize: FONT_SIZE.sm }}>
                  {h.symbol}
                </Typography>
                <Delta value={h.percentChange / 100} size="micro" showIcon={false} />
              </Box>
              {[false, true].map((side) => (
                <Box
                  key={String(side)}
                  sx={{
                    display: { xs: side === up ? 'flex' : 'none', sm: 'flex' },
                    justifyContent: side ? 'flex-start' : 'flex-end',
                    height: 18,
                    borderLeft: side ? '1px solid' : 0,
                    borderRight: side ? 0 : '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  {side === up && (
                    <Box
                      sx={{
                        width: `${width}%`,
                        minWidth: mounted ? 3 : 0,
                        height: '100%',
                        borderRadius: side ? '0 5px 5px 0' : '5px 0 0 5px',
                        bgcolor: up ? 'var(--pd-up)' : 'var(--pd-down)',
                        opacity: 0.85,
                        transition: `width 900ms ${MOTION.easeOut} ${i * 50}ms`,
                      }}
                    />
                  )}
                </Box>
              ))}
              <Delta value={h.dayGL} format="currency" size="small" showIcon={false} sx={{ justifySelf: 'end' }} />
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

export default function Today() {
  const theme = useTheme();
  const navigate = useNavigate();

  const openResearch = React.useCallback(
    (symbol: string) => {
      navigate(`/research?searchText=${symbol}`, { state: { from: '/today', fromLabel: 'Today' } });
    },
    [navigate]
  );

  const [recap, setRecap] = React.useState<DailyRecap | null>(null);
  const [recapLoading, setRecapLoading] = React.useState(true);

  const [brief, setBrief] = React.useState<PortfolioBrief | null>(null);
  const [briefLoading, setBriefLoading] = React.useState(true);
  const [briefError, setBriefError] = React.useState<string | null>(null);

  const [movers, setMovers] = React.useState<MarketMovers | null>(null);
  const [moversLoading, setMoversLoading] = React.useState(true);
  const [moversError, setMoversError] = React.useState<string | null>(null);

  const loadRecap = React.useCallback(() => {
    setRecapLoading(true);
    apis.dashboard
      .getDailyRecap()
      .then(setRecap)
      .catch((err) => {
        toast.error(err.message || 'Failed to load daily recap');
        setRecap(null);
      })
      .finally(() => setRecapLoading(false));
  }, []);

  const loadBrief = React.useCallback(() => {
    setBriefLoading(true);
    setBriefError(null);
    apis.dashboard
      .getBrief()
      .then(setBrief)
      .catch((err) => {
        setBrief(null);
        setBriefError(err.message || 'Failed to load your brief');
        toast.error(err.message || 'Failed to load your brief');
      })
      .finally(() => setBriefLoading(false));
  }, []);

  const loadMovers = React.useCallback((refresh = false) => {
    setMoversLoading(true);
    setMoversError(null);
    apis.live
      .getMarketMovers(refresh)
      .then((data) => setMovers(data))
      .catch((err) => {
        setMovers(null);
        setMoversError(err.message || 'Failed to load market movers');
        toast.error(err.message || 'Failed to load market movers');
      })
      .finally(() => setMoversLoading(false));
  }, []);

  React.useEffect(() => {
    loadRecap();
    loadBrief();
    loadMovers(false);
  }, [loadRecap, loadBrief, loadMovers]);

  return (
    <Stack spacing={2}>
      <TodayHero recap={recap} loading={recapLoading} onRefresh={loadRecap} />

      {/* Lead with what changed since the user last looked, before the market at large. */}
      <PortfolioBriefCard brief={brief} loading={briefLoading} error={briefError} />

      {/* Extended-hours movement, rendered only while pre-market or after-hours runs. */}
      <SessionMovementCard extended={recap?.extended ?? null} loading={recapLoading} />

      <SectionCard title="How your holdings moved" icon="tabler:arrows-diff" iconColor={theme.palette.primary.main}>
        {recapLoading && !recap ? (
          <ListSkeleton />
        ) : recap && recap.holdings.length > 0 ? (
          <HoldingMoves holdings={recap.holdings} onOpen={openResearch} />
        ) : (
          <EmptyState icon="tabler:arrows-diff" text="None of your holdings have a quote for today yet." />
        )}
      </SectionCard>

      {/* Market-wide movers */}
      <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', justifyContent: 'space-between', mt: 1.5 }}>
        <Typography
          component="h2"
          sx={{ fontFamily: FONT_STACK_DISPLAY, fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.025em' }}
        >
          Across the market
        </Typography>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          {movers && (
            <Typography sx={{ fontSize: '0.65rem', color: 'text.disabled' }}>
              {moment(movers.generatedAt).fromNow()}
            </Typography>
          )}
          <Tooltip title="Refresh market movers">
            <span>
              <IconButton
                size="small"
                onClick={() => loadMovers(true)}
                disabled={moversLoading}
                sx={{ color: 'text.disabled' }}
              >
                <Iconify icon="mingcute:refresh-3-fill" width={16} />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      </Stack>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <SectionCard title="Biggest gainers" icon="eva:trending-up-fill" iconColor={theme.palette.success.main}>
            {moversLoading ? (
              <ListSkeleton rows={6} />
            ) : moversError ? (
              <EmptyState icon="mdi:alert-circle-outline" text={moversError} />
            ) : movers && movers.gainers.length > 0 ? (
              <Stack divider={<Divider />}>
                {movers.gainers.map((m, i) => (
                  <MarketMoverRow key={m.symbol} m={m} rank={i + 1} onOpen={openResearch} />
                ))}
              </Stack>
            ) : (
              <EmptyState icon="eva:trending-up-fill" text="No market gainers available right now." />
            )}
          </SectionCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <SectionCard title="Biggest losers" icon="eva:trending-down-fill" iconColor={theme.palette.error.main}>
            {moversLoading ? (
              <ListSkeleton rows={6} />
            ) : moversError ? (
              <EmptyState icon="mdi:alert-circle-outline" text={moversError} />
            ) : movers && movers.losers.length > 0 ? (
              <Stack divider={<Divider />}>
                {movers.losers.map((m, i) => (
                  <MarketMoverRow key={m.symbol} m={m} rank={i + 1} onOpen={openResearch} />
                ))}
              </Stack>
            ) : (
              <EmptyState icon="eva:trending-down-fill" text="No market losers available right now." />
            )}
          </SectionCard>
        </Grid>
      </Grid>

      {/* Market news */}
      <MarketNewsCard />
    </Stack>
  );
}
