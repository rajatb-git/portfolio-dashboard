import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import { FONT_SIZE, FONT_STACK_DISPLAY, MOTION } from '@/components/ThemeRegistry/tokens';
import Panel from '@/components/ui/Panel';
import { fnShortenCurrency } from '@/utils/formatNumber';

type DriftRow = {
  symbol: string;
  currentPercent: number;
  targetPercent: number;
  action: 'buy' | 'sell' | 'hold';
  tradeValue: number;
};

/**
 * Each holding's weight against its target. The filled part is what you hold
 * up to the target; the gap is what to buy (dashed) or the excess to sell
 * (solid red). It redraws as targets are typed, so the effect of a change is
 * visible before it is saved.
 */
export default function DriftChart({ rows }: { rows: DriftRow[] }) {
  const max = Math.max(10, ...rows.flatMap((r) => [r.currentPercent, r.targetPercent])) * 1.08;
  const pct = (v: number) => `${(Math.max(0, v) / max) * 100}%`;
  const sorted = [...rows].sort(
    (a, b) => Math.abs(b.currentPercent - b.targetPercent) - Math.abs(a.currentPercent - a.targetPercent)
  );

  return (
    <Panel title="Current against target" icon="tabler:target-arrow" subtitle="Largest gaps first" sx={{ mb: 2 }}>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1.25 }}>
        {sorted.map((r) => {
          const lo = Math.min(r.currentPercent, r.targetPercent);
          const hi = Math.max(r.currentPercent, r.targetPercent);
          const under = r.currentPercent < r.targetPercent;
          const label =
            r.action === 'hold'
              ? 'On target'
              : `${r.action === 'buy' ? 'Buy' : 'Sell'} ${fnShortenCurrency(r.tradeValue)}`;
          return (
            <Box
              component="li"
              key={r.symbol}
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '56px 1fr 84px', sm: '72px 1fr 120px' },
                gap: 1.5,
                alignItems: 'center',
              }}
            >
              <Typography sx={{ fontFamily: FONT_STACK_DISPLAY, fontWeight: 700, fontSize: FONT_SIZE.sm }}>
                {r.symbol}
              </Typography>
              <Tooltip title={`Holding ${r.currentPercent.toFixed(1)}%, target ${r.targetPercent.toFixed(1)}%`}>
                <Box sx={{ position: 'relative', height: 14, borderRadius: 7, bgcolor: 'action.hover' }}>
                  <Box
                    sx={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: pct(lo),
                      borderRadius: 7,
                      bgcolor: 'primary.main',
                      opacity: 0.75,
                      transition: `width ${MOTION.slow} ${MOTION.easeOut}`,
                    }}
                  />
                  {r.action !== 'hold' && (
                    <Box
                      sx={{
                        position: 'absolute',
                        left: pct(lo),
                        top: 0,
                        bottom: 0,
                        width: `calc(${pct(hi)} - ${pct(lo)})`,
                        borderRadius: '0 7px 7px 0',
                        ...(under
                          ? { border: '1.5px dashed var(--pd-up)', bgcolor: 'var(--pd-up-bg)' }
                          : { bgcolor: 'var(--pd-down)', opacity: 0.8 }),
                        transition: `left ${MOTION.slow} ${MOTION.easeOut}, width ${MOTION.slow} ${MOTION.easeOut}`,
                      }}
                    />
                  )}
                  <Box
                    aria-hidden
                    sx={{
                      position: 'absolute',
                      top: -4,
                      bottom: -4,
                      left: pct(r.targetPercent),
                      width: 2,
                      ml: '-1px',
                      borderRadius: 1,
                      bgcolor: 'text.primary',
                      transition: `left ${MOTION.slow} ${MOTION.spring}`,
                    }}
                  />
                </Box>
              </Tooltip>
              <Typography
                data-numeric=""
                sx={{
                  fontSize: FONT_SIZE.sm,
                  fontWeight: 600,
                  textAlign: 'right',
                  color:
                    r.action === 'buy' ? 'var(--pd-up)' : r.action === 'sell' ? 'var(--pd-down)' : 'text.secondary',
                }}
              >
                {label}
              </Typography>
            </Box>
          );
        })}
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2.5, mt: 2 }}>
        {[
          { label: 'Held, up to target', sx: { bgcolor: 'primary.main', opacity: 0.75 } },
          { label: 'Short of target', sx: { border: '1.5px dashed var(--pd-up)', bgcolor: 'var(--pd-up-bg)' } },
          { label: 'Over target', sx: { bgcolor: 'var(--pd-down)', opacity: 0.8 } },
          { label: 'Target', sx: { width: 2, bgcolor: 'text.primary' } },
        ].map((k) => (
          <Box key={k.label} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Box sx={{ width: 14, height: 10, borderRadius: '3px', ...k.sx }} />
            <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>{k.label}</Typography>
          </Box>
        ))}
      </Box>
    </Panel>
  );
}
