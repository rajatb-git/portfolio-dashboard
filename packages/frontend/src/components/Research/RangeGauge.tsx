import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import * as React from 'react';

import { BRAND, FONT_SIZE, MOTION } from '@/components/ThemeRegistry/tokens';
import { fnCurrency } from '@/utils/formatNumber';

type Marker = { value: number; label: string };

type RangeGaugeProps = {
  label: string;
  low?: number | null;
  high?: number | null;
  value?: number | null;
  /** Reference ticks, e.g. the open or the previous close. */
  markers?: Marker[];
};

const clampPct = (v: number, low: number, high: number) =>
  high > low ? Math.max(0, Math.min(100, ((v - low) / (high - low)) * 100)) : 50;

/** Where the price sits between a low and a high, with the needle sliding in from the low. */
export default function RangeGauge({ label, low, high, value, markers = [] }: RangeGaugeProps) {
  const ready = low != null && high != null && value != null && high > 0;
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  if (!ready) return null;
  const pct = mounted ? clampPct(value, low, high) : 0;

  return (
    <Box sx={{ minWidth: 0 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 0.75 }}>
        <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary', fontWeight: 500 }}>{label}</Typography>
        <Typography data-numeric="" sx={{ fontSize: FONT_SIZE.xs, color: 'text.disabled' }}>
          {Math.round(clampPct(value, low, high))}% of range
        </Typography>
      </Box>

      <Box sx={{ position: 'relative', height: 6, borderRadius: 3, bgcolor: 'action.hover' }}>
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            right: 'auto',
            width: `${pct}%`,
            borderRadius: 3,
            backgroundImage: BRAND.gradient,
            opacity: 0.55,
            transition: `width 1100ms ${MOTION.easeOut}`,
          }}
        />
        {markers.map((m) => (
          <Tooltip key={m.label} title={`${m.label} ${fnCurrency(m.value)}`}>
            <Box
              sx={{
                position: 'absolute',
                top: -3,
                left: `${clampPct(m.value, low, high)}%`,
                width: 2,
                height: 12,
                ml: '-1px',
                borderRadius: 1,
                bgcolor: 'text.disabled',
              }}
            />
          </Tooltip>
        ))}
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            top: '50%',
            left: `${pct}%`,
            width: 14,
            height: 14,
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            bgcolor: 'background.paper',
            border: '3px solid',
            borderColor: 'primary.light',
            boxShadow: BRAND.glow,
            transition: `left 1100ms ${MOTION.easeOut}`,
          }}
        />
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.75 }}>
        <Typography data-numeric="" sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>
          {fnCurrency(low)}
        </Typography>
        <Typography data-numeric="" sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>
          {fnCurrency(high)}
        </Typography>
      </Box>
    </Box>
  );
}
