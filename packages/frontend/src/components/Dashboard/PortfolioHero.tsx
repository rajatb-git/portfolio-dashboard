import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import moment from 'moment';
import * as React from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import apis from '@/api';
import type { HoldingAggregate, PerformancePoint } from '@/api/dashboard';
import { FONT_SIZE, FONT_STACK, MOTION, RADIUS, SERIES } from '@/components/ThemeRegistry/tokens';
import AnimatedNumber from '@/components/ui/AnimatedNumber';
import AreaTrend, { type TrendPoint } from '@/components/ui/AreaTrend';
import Delta from '@/components/ui/Delta';
import { useSentiment } from '@/components/ui/useSentiment';
import { fnCurrency } from '@/utils/formatNumber';
import { portfolioDay } from '@/utils/portfolioDay';

type PortfolioHeroProps = {
  rows: HoldingAggregate[];
  value: number;
  invested: number;
  gl: number;
  glPercent: number;
  cash: number;
  accountCount: number;
  loading: boolean;
};

const RANGES = [
  { id: '1M', months: 1 },
  { id: '3M', months: 3 },
  { id: '6M', months: 6 },
  { id: '1Y', months: 12 },
  { id: 'All', months: null },
] as const;
type RangeId = (typeof RANGES)[number]['id'];

const MAX_SEGMENTS = 7;

/** The holdings as one bar, widest first, so concentration is visible at a glance. */
function AllocationBar({ rows, total }: { rows: HoldingAggregate[]; total: number }) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const bySymbol = new Map<string, number>();
  for (const r of rows) bySymbol.set(r.symbol, (bySymbol.get(r.symbol) ?? 0) + (r.marketValue || 0));
  const sorted = [...bySymbol.entries()].sort((a, b) => b[1] - a[1]);
  const head = sorted.slice(0, MAX_SEGMENTS);
  const rest = sorted.slice(MAX_SEGMENTS).reduce((s, [, v]) => s + v, 0);
  const segments = [...head.map(([symbol, v]) => ({ symbol, v })), ...(rest > 0 ? [{ symbol: 'Other', v: rest }] : [])];

  if (total <= 0 || segments.length === 0) return null;

  return (
    <Box>
      <Box sx={{ display: 'flex', height: 10, gap: '3px', borderRadius: 5, overflow: 'hidden' }}>
        {segments.map((s, i) => (
          <Tooltip key={s.symbol} title={`${s.symbol}: ${fnCurrency(s.v)}, ${((s.v / total) * 100).toFixed(1)}%`}>
            <Box
              sx={{
                flexGrow: mounted ? s.v : 0,
                flexBasis: 0,
                minWidth: mounted ? 3 : 0,
                bgcolor: s.symbol === 'Other' ? 'text.disabled' : SERIES[i % SERIES.length],
                transition: `flex-grow 1000ms ${MOTION.easeOut} ${i * 60}ms`,
              }}
            />
          </Tooltip>
        ))}
      </Box>
      <Box
        component="ul"
        sx={{ listStyle: 'none', m: 0, p: 0, mt: 1.25, display: 'flex', flexWrap: 'wrap', columnGap: 2, rowGap: 0.75 }}
      >
        {segments.map((s, i) => (
          <Box component="li" key={s.symbol} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Box
              sx={{
                width: 8,
                height: 8,
                borderRadius: '2px',
                bgcolor: s.symbol === 'Other' ? 'text.disabled' : SERIES[i % SERIES.length],
              }}
            />
            {s.symbol === 'Other' ? (
              <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>Other</Typography>
            ) : (
              <Typography
                component={Link}
                to={`/research?searchText=${encodeURIComponent(s.symbol)}`}
                sx={{
                  fontSize: FONT_SIZE.xs,
                  fontWeight: 600,
                  color: 'text.primary',
                  textDecoration: 'none',
                  '&:hover': { textDecoration: 'underline' },
                }}
              >
                {s.symbol}
              </Typography>
            )}
            <Typography data-numeric="" sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>
              {((s.v / total) * 100).toFixed(1)}%
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

function Figure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary', mb: 0.25 }}>{label}</Typography>
      <Box sx={{ fontSize: '1.0625rem', fontWeight: 600 }}>{children}</Box>
    </Box>
  );
}

/**
 * The top of the Dashboard: what the portfolio is worth, how today went, and
 * how it got here. Hovering the chart replaces the headline with that day.
 */
export default function PortfolioHero({
  rows,
  value,
  invested,
  gl,
  glPercent,
  cash,
  accountCount,
  loading,
}: PortfolioHeroProps) {
  const [history, setHistory] = React.useState<PerformancePoint[] | null>(null);
  const [range, setRange] = React.useState<RangeId>('3M');
  const [hovered, setHovered] = React.useState<TrendPoint | null>(null);

  React.useEffect(() => {
    apis.dashboard
      .getPerformance()
      .then((res) => setHistory(res ?? []))
      .catch((err) => {
        setHistory([]);
        toast.error(err.message || 'Failed to load portfolio history', { toastId: 'portfolio-history' });
      });
  }, []);

  const points = React.useMemo<TrendPoint[]>(() => {
    if (!history?.length) return [];
    const months = RANGES.find((r) => r.id === range)?.months;
    const from = months ? moment().subtract(months, 'months').valueOf() : -Infinity;
    const pts = history.map((p) => ({ t: moment(p.date).valueOf(), v: p.value })).filter((p) => p.t >= from);
    // Today's live value finishes the line, so it ends where the headline is.
    if (value > 0 && pts.length) pts.push({ t: Date.now(), v: value });
    return pts;
  }, [history, range, value]);

  const day = portfolioDay(rows);
  const rangeStart = points[0]?.v;
  const rangeChange = rangeStart ? value - rangeStart : null;
  const tone = useSentiment(rangeChange ?? day.dayGL);
  const positions = new Set(rows.map((r) => r.symbol)).size;

  const shown = hovered ?? (value ? { t: Date.now(), v: value } : null);
  const hoveredChange = hovered && rangeStart ? (hovered.v - rangeStart) / rangeStart : null;

  return (
    <Card sx={{ mb: 2, position: 'relative', overflow: 'hidden' }}>
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(90% 80% at 0% 0%, ${tone.bg} 0%, transparent 60%)`,
          pointerEvents: 'none',
        }}
      />

      <Box sx={{ position: 'relative', px: { xs: 2, sm: 3 }, pt: { xs: 2, sm: 3 } }}>
        <Box
          sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
              {hovered ? moment(hovered.t).format('dddd, MMM D, YYYY') : 'Portfolio value'}
            </Typography>
            {loading && !value ? (
              <Skeleton width={280} height={64} />
            ) : (
              <AnimatedNumber
                value={shown?.v}
                format={fnCurrency}
                duration={hovered ? 0 : 900}
                sx={{
                  display: 'block',
                  fontFamily: FONT_STACK,
                  fontVariantNumeric: 'tabular-nums',
                  fontSize: { xs: '2.5rem', sm: '3.25rem' },
                  fontWeight: 650,
                  letterSpacing: '-0.05em',
                  lineHeight: 1.1,
                }}
              />
            )}
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'baseline',
                columnGap: 2,
                rowGap: 0.5,
                mt: 0.75,
                minHeight: 24,
              }}
            >
              {hovered ? (
                hoveredChange != null && (
                  <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
                    <Delta value={hoveredChange} size="medium" /> since the start of the range
                  </Typography>
                )
              ) : (
                <>
                  <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
                    <Delta value={day.dayGL} format="currency" size="medium" />{' '}
                    <Delta value={day.dayPct} size="small" showIcon={false} /> today
                  </Typography>
                  {rangeChange != null && (
                    <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
                      <Delta value={rangeChange} format="currency" size="medium" showIcon={false} /> over{' '}
                      {range === 'All'
                        ? 'all time'
                        : range === '1Y'
                          ? 'the year'
                          : `${range.replace('M', '')} month${range === '1M' ? '' : 's'}`}
                    </Typography>
                  )}
                </>
              )}
            </Box>
          </Box>

          <ToggleButtonGroup
            size="small"
            exclusive
            value={range}
            onChange={(_e, next: RangeId | null) => next && setRange(next)}
            aria-label="Chart range"
          >
            {RANGES.map((r) => (
              <ToggleButton key={r.id} value={r.id} sx={{ px: 1.25 }}>
                {r.id}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Box>
      </Box>

      <Box sx={{ position: 'relative', mt: 1 }}>
        {history == null ? (
          <Skeleton variant="rectangular" height={180} sx={{ mx: 3, borderRadius: `${RADIUS.lg}px` }} />
        ) : points.length > 1 ? (
          <AreaTrend
            key={range}
            points={points}
            color={tone.main}
            height={{ xs: 140, sm: 190 }}
            onHover={setHovered}
            label={`Portfolio value over ${range}, ${rangeChange != null && rangeChange >= 0 ? 'up' : 'down'} ${fnCurrency(Math.abs(rangeChange ?? 0))}`}
          />
        ) : (
          <Typography sx={{ px: 3, pb: 3, fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
            The chart fills in as the app records a value each day.
          </Typography>
        )}
      </Box>

      <Box
        sx={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr)) 2fr' },
          gap: { xs: 2, md: 3 },
          alignItems: 'start',
          px: { xs: 2, sm: 3 },
          py: 2,
          borderTop: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Figure label="Total gain">
          {loading ? <Skeleton width={90} /> : <Delta value={gl} format="currency" size="medium" />}
          {!loading && invested > 0 && <Delta value={glPercent} size="small" showIcon={false} sx={{ ml: 0.75 }} />}
        </Figure>
        <Figure label="Invested">
          <Box component="span" data-numeric="">
            {loading ? <Skeleton width={90} /> : fnCurrency(invested)}
          </Box>
        </Figure>
        <Figure label="Cash">
          <Box component="span" data-numeric="" sx={{ color: cash < 0 ? 'var(--pd-down)' : undefined }}>
            {loading ? <Skeleton width={70} /> : fnCurrency(cash)}
          </Box>
        </Figure>
        <Figure label="Holdings">
          <Box component="span" data-numeric="">
            {positions}
          </Box>{' '}
          <Box component="span" sx={{ color: 'text.secondary', fontWeight: 450, fontSize: FONT_SIZE.sm }}>
            in {accountCount} account{accountCount === 1 ? '' : 's'}
          </Box>
        </Figure>
        <Box sx={{ gridColumn: { xs: '1 / -1', md: 'auto' }, minWidth: 0 }}>
          <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary', mb: 0.75 }}>Allocation</Typography>
          {loading ? <Skeleton height={10} /> : <AllocationBar rows={rows} total={value} />}
        </Box>
      </Box>
    </Card>
  );
}
