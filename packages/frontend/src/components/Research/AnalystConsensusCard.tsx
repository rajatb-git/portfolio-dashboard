import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import moment from 'moment';
import * as React from 'react';

import { FONT_SIZE, FONT_STACK_DISPLAY, MOTION } from '@/components/ThemeRegistry/tokens';
import Panel from '@/components/ui/Panel';
import type { IRecommendation } from '@/models/RecommendationModel';

type Props = {
  recommendation?: IRecommendation;
  isLoading: boolean;
};

const BUCKETS = [
  { key: 'strongBuy', label: 'Strong buy', color: 'var(--pd-up)', opacity: 1 },
  { key: 'buy', label: 'Buy', color: 'var(--pd-up)', opacity: 0.55 },
  { key: 'hold', label: 'Hold', color: 'var(--pd-flat)', opacity: 0.7 },
  { key: 'sell', label: 'Sell', color: 'var(--pd-down)', opacity: 0.55 },
  { key: 'strongSell', label: 'Strong sell', color: 'var(--pd-down)', opacity: 1 },
] as const;

// Strong buy = 5 … strong sell = 1, averaged across every analyst.
function verdict(score: number) {
  if (score >= 4.5) return { text: 'Strong buy', color: 'var(--pd-up)' };
  if (score >= 3.5) return { text: 'Buy', color: 'var(--pd-up)' };
  if (score > 2.5) return { text: 'Hold', color: 'text.primary' };
  if (score > 1.5) return { text: 'Sell', color: 'var(--pd-down)' };
  return { text: 'Strong sell', color: 'var(--pd-down)' };
}

/** What the street thinks, as a verdict first and the split behind it second. */
export default function AnalystConsensusCard({ recommendation, isLoading }: Props) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const counts = BUCKETS.map((b) => ({ ...b, value: recommendation?.[b.key] ?? 0 }));
  const total = counts.reduce((sum, c) => sum + c.value, 0);
  const score = total ? counts.reduce((sum, c, i) => sum + c.value * (5 - i), 0) / total : 0;
  const v = verdict(score);

  return (
    <Panel
      title="Analyst consensus"
      icon="tabler:users-group"
      subtitle={
        recommendation?.period ? `Ratings as of ${moment(recommendation.period).format('MMM YYYY')}` : undefined
      }
    >
      {isLoading ? (
        <Skeleton variant="rounded" height={150} />
      ) : !total ? (
        <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>No analysts cover this symbol.</Typography>
      ) : (
        <>
          <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 2, mb: 1.5 }}>
            <Typography
              sx={{
                fontFamily: FONT_STACK_DISPLAY,
                fontSize: '2rem',
                fontWeight: 750,
                letterSpacing: '-0.04em',
                lineHeight: 1,
                color: v.color,
              }}
            >
              {v.text}
            </Typography>
            <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary', textAlign: 'right' }}>
              <Box component="span" data-numeric="" sx={{ color: 'text.primary', fontWeight: 600 }}>
                {score.toFixed(1)}
              </Box>{' '}
              of 5 from {total} analysts
            </Typography>
          </Box>

          <Box
            role="img"
            aria-label={counts.map((c) => `${c.label} ${c.value}`).join(', ')}
            sx={{ display: 'flex', height: 12, gap: '3px', borderRadius: 6, overflow: 'hidden', mb: 2 }}
          >
            {counts.map(
              (c, i) =>
                c.value > 0 && (
                  <Tooltip key={c.key} title={`${c.label}: ${c.value}`}>
                    <Box
                      sx={{
                        flexGrow: mounted ? c.value : 0,
                        flexBasis: 0,
                        minWidth: mounted ? 4 : 0,
                        bgcolor: c.color,
                        opacity: c.opacity,
                        transition: `flex-grow 900ms ${MOTION.easeOut} ${i * 70}ms`,
                      }}
                    />
                  </Tooltip>
                )
            )}
          </Box>

          <Box sx={{ display: 'grid', gap: 0.75 }}>
            {counts.map((c) => (
              <Box
                key={c.key}
                sx={{ display: 'grid', gridTemplateColumns: '12px 1fr auto 44px', alignItems: 'center', gap: 1 }}
              >
                <Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: c.color, opacity: c.opacity }} />
                <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>{c.label}</Typography>
                <Typography data-numeric="" sx={{ fontSize: FONT_SIZE.sm, fontWeight: 600 }}>
                  {c.value}
                </Typography>
                <Typography data-numeric="" sx={{ fontSize: FONT_SIZE.xs, color: 'text.disabled', textAlign: 'right' }}>
                  {Math.round((c.value / total) * 100)}%
                </Typography>
              </Box>
            ))}
          </Box>
        </>
      )}
    </Panel>
  );
}
