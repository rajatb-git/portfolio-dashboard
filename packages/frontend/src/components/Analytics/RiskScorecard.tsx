import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import * as React from 'react';

import type { RiskMetrics } from '@/api/analytics';
import { FONT_SIZE, FONT_STACK, MOTION } from '@/components/ThemeRegistry/tokens';

type Tone = 'up' | 'down' | 'warn' | 'flat';

type Score = {
  label: string;
  value: string;
  verdict: string;
  tone: Tone;
  /** Where the value sits on the metric's usual scale, 0–1. */
  position: number;
  hint: string;
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const color = (tone: Tone) => (tone === 'warn' ? 'var(--pd-warn)' : `var(--pd-${tone})`);

// Plain-English bands so the numbers mean something to someone who doesn't
// know what a good Sharpe ratio is.
function scores(m: RiskMetrics): Score[] {
  const ret = m.annualizedReturn;
  const vol = m.volatility;
  const dd = Math.abs(m.maxDrawdown);
  return [
    {
      label: 'Annualized return',
      value: `${ret >= 0 ? '+' : ''}${ret}%`,
      verdict: ret >= 15 ? 'Strong' : ret >= 7 ? 'Solid' : ret >= 0 ? 'Modest' : 'Losing',
      tone: ret >= 0 ? 'up' : 'down',
      position: clamp01((ret + 20) / 60),
      hint: 'Compound yearly growth over the history the app has recorded, after netting out deposits and withdrawals.',
    },
    {
      label: 'Volatility',
      value: `${vol}%`,
      verdict: vol < 12 ? 'Calm' : vol < 25 ? 'Moderate' : 'Volatile',
      tone: vol < 12 ? 'up' : vol < 25 ? 'warn' : 'down',
      position: clamp01(vol / 50),
      hint: 'How much daily returns swing, annualized. The S&P 500 usually runs around 15–18%.',
    },
    {
      label: 'Sharpe ratio',
      value: `${m.sharpeRatio}`,
      verdict: m.sharpeRatio >= 2 ? 'Excellent' : m.sharpeRatio >= 1 ? 'Good' : m.sharpeRatio >= 0.5 ? 'Fair' : 'Weak',
      tone: m.sharpeRatio >= 1 ? 'up' : m.sharpeRatio >= 0.5 ? 'warn' : 'down',
      position: clamp01(m.sharpeRatio / 3),
      hint: 'Return earned per unit of volatility. Above 1 is good; above 2 is rare.',
    },
    {
      label: 'Worst drop',
      value: `-${dd}%`,
      verdict: dd <= 5 ? 'Shallow' : dd <= 15 ? 'Moderate' : 'Deep',
      tone: dd <= 5 ? 'up' : dd <= 15 ? 'warn' : 'down',
      position: clamp01(dd / 50),
      hint: 'The largest fall from a peak to a later low (maximum drawdown).',
    },
    {
      label: 'Beta',
      value: `${m.beta}`,
      verdict: m.beta < 0.8 ? 'Defensive' : m.beta <= 1.2 ? 'Moves with the market' : 'Amplifies the market',
      tone: m.beta <= 1.2 ? 'flat' : 'warn',
      position: clamp01(m.beta / 2),
      hint: 'How much the portfolio moves when the S&P 500 moves 1%. Above 1 swings harder than the market.',
    },
  ];
}

/** The portfolio's risk profile in five numbers, each with what it means. */
export default function RiskScorecard({ metrics, isLoading }: { metrics: RiskMetrics | null; isLoading: boolean }) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    if (!metrics) return;
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, [metrics]);

  if (!isLoading && !metrics) return null;

  return (
    <Card sx={{ mb: 2 }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(5, minmax(0, 1fr))' },
          '& > *': { borderColor: 'divider' },
        }}
      >
        {isLoading || !metrics
          ? Array.from({ length: 5 }, (_, i) => (
              <Box key={i} sx={{ p: 2 }}>
                <Skeleton width="60%" />
                <Skeleton height={40} width="50%" />
                <Skeleton height={6} />
              </Box>
            ))
          : scores(metrics).map((sc, i) => (
              <Tooltip key={sc.label} title={sc.hint}>
                <Box
                  sx={{
                    p: { xs: 1.75, sm: 2.25 },
                    borderLeft: { md: i === 0 ? 0 : '1px solid' },
                    borderTop: { xs: i < 2 ? 0 : '1px solid', md: 0 },
                    borderRight: { xs: i % 2 === 0 ? '1px solid' : 0, md: 0 },
                    gridColumn: { xs: i === 4 ? '1 / -1' : 'auto', md: 'auto' },
                  }}
                >
                  <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>{sc.label}</Typography>
                  <Typography
                    sx={{
                      fontFamily: FONT_STACK,
                      fontVariantNumeric: 'tabular-nums',
                      fontSize: { xs: '1.625rem', sm: '1.875rem' },
                      fontWeight: 650,
                      letterSpacing: '-0.04em',
                      lineHeight: 1.2,
                      mt: 0.25,
                    }}
                  >
                    {sc.value}
                  </Typography>
                  <Typography sx={{ fontSize: FONT_SIZE.xs, fontWeight: 600, color: color(sc.tone), mb: 1 }}>
                    {sc.verdict}
                  </Typography>
                  <Box sx={{ position: 'relative', height: 4, borderRadius: 2, bgcolor: 'action.hover' }}>
                    <Box
                      sx={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${mounted ? sc.position * 100 : 0}%`,
                        borderRadius: 2,
                        bgcolor: color(sc.tone),
                        transition: `width 1000ms ${MOTION.easeOut} ${i * 80}ms`,
                      }}
                    />
                  </Box>
                </Box>
              </Tooltip>
            ))}
      </Box>
    </Card>
  );
}
