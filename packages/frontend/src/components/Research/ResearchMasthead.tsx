import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import moment from 'moment';
import * as React from 'react';
import { toast } from 'react-toastify';

import apis from '@/api';
import type { SymbolPosition } from '@/api/holdings';
import { Iconify } from '@/components/Iconify';
import { BRAND, FONT_SIZE, FONT_STACK, FONT_STACK_DISPLAY, MOTION, RADIUS } from '@/components/ThemeRegistry/tokens';
import AnimatedNumber from '@/components/ui/AnimatedNumber';
import Delta from '@/components/ui/Delta';
import ToolbarButton from '@/components/ui/ToolbarButton';
import { useSentiment } from '@/components/ui/useSentiment';
import type { CompanyProfile } from '@/models/CompanyProfileModel';
import type { IPriceStore } from '@/models/PriceStoreModel';
import { fnCurrency } from '@/utils/formatNumber';

import RangeGauge from './RangeGauge';

type ResearchMastheadProps = {
  symbol: string;
  profile?: CompanyProfile;
  isProfileLoading: boolean;
  price?: IPriceStore;
  isPriceLoading: boolean;
  week52?: { low?: number; high?: number };
  positions: SymbolPosition[];
  onRefresh: () => void;
  isRefreshing: boolean;
  back?: { label: string; onClick: () => void };
  onJumpToPosition: () => void;
};

// Finnhub names exchanges the way the SEC does; people say "Nasdaq" and "NYSE".
function shortExchange(exchange?: string) {
  if (!exchange) return null;
  const upper = exchange.toUpperCase();
  if (upper.includes('NASDAQ')) return 'Nasdaq';
  if (upper.includes('NEW YORK')) return 'NYSE';
  return exchange
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .split(/,|\s-\s/)[0];
}

type HistoryPoint = [number, number] | { x: string | number; y: number[] };
const closeOf = (p: HistoryPoint) => (Array.isArray(p) ? p[1] : p.y[3]);

/** Today's session as one line, drawn once across the masthead. */
function useSessionLine(symbol: string) {
  const [closes, setCloses] = React.useState<number[]>([]);

  React.useEffect(() => {
    let cancelled = false;
    setCloses([]);
    const load = async () => {
      // Before the open there is no session yet; the last five days still
      // say which way the stock has been going.
      const today = (await apis.live.getPriceHistory(symbol, '1d')) as unknown as HistoryPoint[];
      const points =
        today?.length > 2 ? today : ((await apis.live.getPriceHistory(symbol, '5d')) as unknown as HistoryPoint[]);
      if (!cancelled) setCloses((points ?? []).map(closeOf).filter((v) => Number.isFinite(v)));
    };
    load().catch((err) => {
      if (!cancelled) toast.error(err.message || 'Failed to load the session price line', { toastId: err.message });
    });
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  return closes;
}

function SessionLine({ closes, color, baseline }: { closes: number[]; color: string; baseline?: number }) {
  const gradientId = React.useId();
  if (closes.length < 3) return null;
  const all = baseline ? [...closes, baseline] : closes;
  const min = Math.min(...all);
  const max = Math.max(...all);
  const span = max - min || 1;
  const W = 1000;
  const H = 240;
  const y = (v: number) => H - 16 - ((v - min) / span) * (H - 40);
  const pts = closes.map((v, i) => `${((i / (closes.length - 1)) * W).toFixed(1)},${y(v).toFixed(1)}`);
  const line = `M${pts.join(' L')}`;
  const area = `${line} L${W},${H} L0,${H} Z`;

  return (
    <Box
      component="svg"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      aria-hidden
      sx={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        width: '100%',
        height: { xs: '55%', md: '78%' },
        pointerEvents: 'none',
        // Fades out under the name so the line never fights the type.
        maskImage: 'linear-gradient(90deg, transparent 0%, transparent 42%, #000 62%, #000 100%)',
        WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, transparent 42%, #000 62%, #000 100%)',
      }}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {baseline && (
        <line
          x1="0"
          x2={W}
          y1={y(baseline)}
          y2={y(baseline)}
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeDasharray="6 8"
          vectorEffect="non-scaling-stroke"
        />
      )}
      <Box
        component="path"
        d={area}
        fill={`url(#${gradientId})`}
        sx={{ animation: `pd-fade 900ms ${MOTION.easeOut} 700ms backwards` }}
      />
      <Box
        component="path"
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        pathLength={1}
        sx={{
          strokeDasharray: 1,
          strokeDashoffset: 1,
          animation: `pd-draw 1600ms ${MOTION.easeOut} 150ms forwards`,
          filter: `drop-shadow(0 0 6px ${color})`,
        }}
      />
    </Box>
  );
}

function PositionStat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary', mb: 0.25 }}>{label}</Typography>
      <Box sx={{ fontSize: FONT_SIZE.md, fontWeight: 600 }}>{children}</Box>
    </Box>
  );
}

/**
 * The top of a research page. The ticker is set large because it is the
 * subject of everything below it; the session's price line runs behind it.
 */
export default function ResearchMasthead({
  symbol,
  profile,
  isProfileLoading,
  price,
  isPriceLoading,
  week52,
  positions,
  onRefresh,
  isRefreshing,
  back,
  onJumpToPosition,
}: ResearchMastheadProps) {
  const tone = useSentiment(price?.percentChange);
  const closes = useSessionLine(symbol);
  const name = profile?.name || positions[0]?.name || symbol;
  const exchange = shortExchange(profile?.exchange);
  const fresh = price?.priceDate ? moment().diff(moment(price.priceDate), 'minutes') < 15 : false;

  const held = positions.reduce(
    (acc, p) => {
      const pct = p.percentChange || 0;
      acc.qty += p.qty || 0;
      acc.value += p.marketValue || 0;
      acc.gl += p.totalGL || 0;
      acc.cost += p.originalValue || 0;
      if (p.marketValue && pct > -100) acc.day += p.marketValue - p.marketValue / (1 + pct / 100);
      return acc;
    },
    { qty: 0, value: 0, gl: 0, cost: 0, day: 0 }
  );

  return (
    <Card sx={{ position: 'relative', overflow: 'hidden' }}>
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(120% 90% at 100% 0%, ${tone.bg} 0%, transparent 60%)`,
          transition: `background ${MOTION.slow} ${MOTION.easing}`,
        }}
      />
      <Box sx={{ position: 'relative', p: { xs: 2, sm: 3 }, pb: { xs: 2, sm: 2.5 } }}>
        <SessionLine closes={closes} color={tone.main} baseline={price?.prevClose} />
        <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 1.25, mb: { xs: 1.5, sm: 2 } }}>
          {back && (
            <Button
              size="small"
              onClick={back.onClick}
              startIcon={<Iconify icon="tabler:arrow-left" width={16} />}
              sx={{ ml: -1, color: 'text.secondary' }}
            >
              {back.label}
            </Button>
          )}
          <Box sx={{ flexGrow: 1 }} />
          {price && (
            <Tooltip title={`Last checked ${moment(price.updatedAt).format('MMM D, h:mm:ss a')}`}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                {fresh && (
                  <Box aria-hidden sx={{ position: 'relative', width: 8, height: 8 }}>
                    <Box sx={{ position: 'absolute', inset: 0, borderRadius: '50%', bgcolor: tone.main }} />
                    <Box
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: '50%',
                        bgcolor: tone.main,
                        animation: 'pd-ping 2.4s cubic-bezier(0,0,0.2,1) infinite',
                      }}
                    />
                  </Box>
                )}
                <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>
                  {fresh ? 'Live, ' : ''}as of {moment(price.priceDate).format('MMM D, h:mm a')}
                </Typography>
              </Box>
            </Tooltip>
          )}
          <ToolbarButton
            icon="tabler:refresh"
            label={`Refresh ${symbol} data`}
            onClick={onRefresh}
            busy={isRefreshing}
            color="primary.main"
            size={19}
          />
        </Box>

        <Box
          sx={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.25fr) minmax(260px, 1fr)' },
            gap: { xs: 2.5, md: 5 },
            alignItems: 'end',
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, sm: 2 } }}>
              {isProfileLoading ? (
                <Skeleton
                  variant="rounded"
                  width={64}
                  height={64}
                  sx={{ borderRadius: `${RADIUS.lg}px`, flexShrink: 0 }}
                />
              ) : (
                <Avatar
                  src={profile?.logo || undefined}
                  alt=""
                  variant="rounded"
                  sx={{
                    width: { xs: 52, sm: 64 },
                    height: { xs: 52, sm: 64 },
                    borderRadius: `${RADIUS.lg}px`,
                    flexShrink: 0,
                    bgcolor: profile?.logo ? '#fff' : undefined,
                    backgroundImage: profile?.logo ? 'none' : BRAND.gradient,
                    color: '#fff',
                    fontFamily: FONT_STACK_DISPLAY,
                    fontWeight: 700,
                    fontSize: '1.5rem',
                    boxShadow: BRAND.glow,
                    '& img': { objectFit: 'contain', p: 0.75 },
                  }}
                >
                  {symbol.slice(0, 1)}
                </Avatar>
              )}
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  component="h1"
                  sx={{
                    fontFamily: FONT_STACK_DISPLAY,
                    fontSize: { xs: '2.75rem', sm: '3.5rem', lg: '4.25rem' },
                    fontWeight: 800,
                    letterSpacing: '-0.055em',
                    lineHeight: 0.9,
                    animation: `pd-rise 600ms ${MOTION.easeOut} backwards`,
                  }}
                >
                  {symbol}
                </Typography>
                {isProfileLoading ? (
                  <Skeleton width={180} />
                ) : (
                  <Typography
                    noWrap
                    sx={{ mt: 0.75, fontSize: FONT_SIZE.md, color: 'text.secondary', fontWeight: 500 }}
                  >
                    {name !== symbol && (
                      <Box component="span" sx={{ color: 'text.primary' }}>
                        {name}
                      </Box>
                    )}
                    {profile?.industry && (
                      <>
                        {name !== symbol ? ', ' : ''}
                        {profile.industry}
                      </>
                    )}
                    {exchange && <> on {exchange}</>}
                  </Typography>
                )}
              </Box>
            </Box>

            <Box sx={{ mt: { xs: 2, sm: 3 } }}>
              {isPriceLoading && !price ? (
                <Skeleton width={260} height={60} />
              ) : !price ? (
                <Typography sx={{ fontSize: '2.5rem', color: 'text.disabled' }}>No quote</Typography>
              ) : (
                <Box sx={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 1.5, rowGap: 0.5 }}>
                  <AnimatedNumber
                    value={price.price}
                    format={fnCurrency}
                    flash
                    sx={{
                      // The headline figure reads better in the UI face than in
                      // the mono the tables use; tabular digits keep it steady
                      // while it counts.
                      fontFamily: FONT_STACK,
                      fontVariantNumeric: 'tabular-nums',
                      fontSize: { xs: '2.25rem', sm: '3rem' },
                      fontWeight: 600,
                      letterSpacing: '-0.045em',
                      lineHeight: 1,
                      px: 0.5,
                      mx: -0.5,
                    }}
                  />
                  <Delta value={price.percentChange / 100} variant="chip" size="medium" />
                  {!!price.change && (
                    <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
                      <Delta value={price.change} format="currency" size="medium" showIcon={false} /> today
                    </Typography>
                  )}
                </Box>
              )}
              {!!price?.extendedPrice && !!price.extendedSession && (
                <Typography sx={{ mt: 1, fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
                  {price.extendedSession === 'pre-market' ? 'Pre-market' : 'After hours'}{' '}
                  <Box component="span" data-numeric="" sx={{ color: 'text.primary' }}>
                    {fnCurrency(price.extendedPrice)}
                  </Box>{' '}
                  <Delta value={(price.extendedPercentChange ?? 0) / 100} size="small" />
                </Typography>
              )}
            </Box>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gap: 2,
              p: 2,
              borderRadius: `${RADIUS.lg}px`,
              bgcolor: (t) => (t.palette.mode === 'light' ? 'rgba(255,255,255,0.75)' : 'rgba(6,8,15,0.55)'),
              backdropFilter: 'blur(10px)',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            {price?.dayLow && price.dayHigh ? (
              <RangeGauge
                label="Today's range"
                low={price.dayLow}
                high={price.dayHigh}
                value={price.price}
                markers={[
                  ...(price.open ? [{ value: price.open, label: 'Open' }] : []),
                  ...(price.prevClose ? [{ value: price.prevClose, label: 'Previous close' }] : []),
                ]}
              />
            ) : (
              <Skeleton height={48} />
            )}
            {week52?.low != null && week52.high != null ? (
              <RangeGauge label="52-week range" low={week52.low} high={week52.high} value={price?.price} />
            ) : null}
          </Box>
        </Box>
      </Box>

      {held.qty > 0 && (
        <Box
          sx={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr)) auto' },
            gap: 2,
            alignItems: 'center',
            px: { xs: 2, sm: 3 },
            py: 1.75,
            borderTop: '1px solid',
            borderColor: 'divider',
            bgcolor: (t) => (t.palette.mode === 'light' ? 'rgba(59,130,246,0.04)' : 'rgba(99,102,241,0.06)'),
          }}
        >
          <PositionStat label="You own">
            <Box component="span" data-numeric="">
              {held.qty.toLocaleString(undefined, { maximumFractionDigits: 6 })}
            </Box>{' '}
            <Box component="span" sx={{ color: 'text.secondary', fontWeight: 450 }}>
              {positions[0]?.type === 'crypto' ? 'coins' : 'shares'}
            </Box>
          </PositionStat>
          <PositionStat label="Market value">
            <Box component="span" data-numeric="">
              {fnCurrency(held.value)}
            </Box>
          </PositionStat>
          <PositionStat label="Total gain">
            <Delta value={held.gl} format="currency" size="medium" />{' '}
            {held.cost > 0 && <Delta value={held.gl / held.cost} size="small" showIcon={false} />}
          </PositionStat>
          <PositionStat label="Today">
            <Delta value={held.day} format="currency" size="medium" />
          </PositionStat>
          <Button
            size="small"
            variant="outlined"
            onClick={onJumpToPosition}
            endIcon={<Iconify icon="tabler:arrow-down" width={16} />}
            sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' }, justifySelf: { xs: 'stretch', sm: 'end' } }}
          >
            Lots and tax
          </Button>
        </Box>
      )}
    </Card>
  );
}
