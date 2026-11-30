import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import moment from 'moment';
import * as React from 'react';

import { FONT_SIZE, MOTION, RADIUS } from '@/components/ThemeRegistry/tokens';
import Panel from '@/components/ui/Panel';

type EarningsEntry = {
  period: string;
  quarter: number;
  year: number;
  epsEstimate: number | null;
  epsActual: number | null;
  surprisePercent: number | null;
};

type Props = {
  history: any[];
  isLoading: boolean;
};

const formatEps = (v: number | null) => (v == null ? '—' : `$${v.toFixed(2)}`);

/**
 * Each quarter as a pair of bars: the estimate as an outline, what the
 * company actually reported filled in. A beat overflows its outline.
 */
export default function ResearchEarningsHistoryCard({ history, isLoading }: Props) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const rows: EarningsEntry[] = (history ?? [])
    .slice(0, 4)
    .map((e: any) => ({
      period: e.period ?? e.date ?? '—',
      quarter: e.quarter,
      year: e.year,
      epsEstimate: e.estimate ?? null,
      epsActual: e.actual ?? null,
      surprisePercent: e.surprisePercent ?? null,
    }))
    .reverse();

  const max = Math.max(0.01, ...rows.flatMap((r) => [Math.abs(r.epsEstimate ?? 0), Math.abs(r.epsActual ?? 0)]));
  const beats = rows.filter((r) => (r.surprisePercent ?? 0) >= 0 && r.surprisePercent != null).length;

  return (
    <Panel
      title="Earnings per share"
      icon="tabler:report-money"
      subtitle={rows.length ? `Beat estimates in ${beats} of the last ${rows.length} quarters` : undefined}
    >
      {isLoading ? (
        <Skeleton variant="rounded" height={200} />
      ) : rows.length === 0 ? (
        <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
          No reported earnings for this symbol.
        </Typography>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))`, gap: 1.5 }}>
          {rows.map((r, i) => {
            const beat = r.surprisePercent != null && r.surprisePercent >= 0;
            const tone = r.surprisePercent == null ? 'flat' : beat ? 'up' : 'down';
            const est = Math.abs(r.epsEstimate ?? 0) / max;
            const act = Math.abs(r.epsActual ?? 0) / max;
            return (
              <Tooltip
                key={r.period}
                title={`Estimate ${formatEps(r.epsEstimate)}, reported ${formatEps(r.epsActual)}`}
              >
                <Box sx={{ minWidth: 0, textAlign: 'center' }}>
                  <Box
                    sx={{
                      position: 'relative',
                      height: 120,
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'center',
                      gap: 0.75,
                    }}
                  >
                    <Box
                      sx={{
                        width: '30%',
                        maxWidth: 26,
                        height: mounted ? `${est * 100}%` : 0,
                        borderRadius: `${RADIUS.sm}px ${RADIUS.sm}px 2px 2px`,
                        border: '1.5px dashed',
                        borderColor: 'text.disabled',
                        transition: `height 800ms ${MOTION.easeOut} ${i * 80}ms`,
                      }}
                    />
                    <Box
                      sx={{
                        width: '30%',
                        maxWidth: 26,
                        height: mounted ? `${act * 100}%` : 0,
                        borderRadius: `${RADIUS.sm}px ${RADIUS.sm}px 2px 2px`,
                        bgcolor: `var(--pd-${tone})`,
                        opacity: 0.9,
                        transition: `height 800ms ${MOTION.easeOut} ${i * 80 + 120}ms`,
                      }}
                    />
                  </Box>
                  <Typography data-numeric="" sx={{ mt: 1, fontSize: FONT_SIZE.sm, fontWeight: 600 }}>
                    {formatEps(r.epsActual)}
                  </Typography>
                  <Typography
                    data-numeric=""
                    sx={{ fontSize: FONT_SIZE.xs, fontWeight: 600, color: `var(--pd-${tone})` }}
                  >
                    {r.surprisePercent == null ? '—' : `${beat ? '+' : ''}${r.surprisePercent.toFixed(1)}%`}
                  </Typography>
                  <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary', mt: 0.25 }}>
                    {r.quarter ? `Q${r.quarter} FY${String(r.year).slice(-2)}` : moment(r.period).format('MMM YYYY')}
                  </Typography>
                </Box>
              </Tooltip>
            );
          })}
        </Box>
      )}
      {rows.length > 0 && !isLoading && (
        <Box sx={{ display: 'flex', gap: 2, mt: 2, justifyContent: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Box
              sx={{ width: 10, height: 10, borderRadius: '2px', border: '1.5px dashed', borderColor: 'text.disabled' }}
            />
            <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>Estimate</Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '2px', bgcolor: 'var(--pd-up)' }} />
            <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>Reported</Typography>
          </Box>
        </Box>
      )}
    </Panel>
  );
}
