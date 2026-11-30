import Box from '@mui/material/Box';
import type { SxProps, Theme } from '@mui/material/styles';
import * as React from 'react';

import { MOTION } from '@/components/ThemeRegistry/tokens';

export type TrendPoint = { t: number; v: number };

type AreaTrendProps = {
  points: TrendPoint[];
  color: string;
  height: number | Record<string, number>;
  /** Called with the point under the pointer, and with null when it leaves. */
  onHover?: (point: TrendPoint | null) => void;
  /** Accessible summary; the chart itself is decorative to screen readers. */
  label: string;
  sx?: SxProps<Theme>;
};

const W = 1000;
const H = 300;

/**
 * A line with a soft fill under it that draws itself in once, and follows the
 * pointer with a crosshair. Stretches to whatever box it is given.
 */
export default function AreaTrend({ points, color, height, onHover, label, sx }: AreaTrendProps) {
  const gradientId = React.useId();
  const [hover, setHover] = React.useState<number | null>(null);
  const boxRef = React.useRef<HTMLDivElement>(null);

  const geometry = React.useMemo(() => {
    if (points.length < 2) return null;
    const vs = points.map((p) => p.v);
    const min = Math.min(...vs);
    const max = Math.max(...vs);
    const span = max - min || 1;
    const xy = points.map((p, i) => ({
      x: (i / (points.length - 1)) * W,
      y: H - 12 - ((p.v - min) / span) * (H - 36),
    }));
    const line = `M${xy.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L')}`;
    return { xy, line, area: `${line} L${W},${H} L0,${H} Z` };
  }, [points]);

  if (!geometry) return null;

  const handleMove = (e: React.PointerEvent) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const i = Math.round(ratio * (points.length - 1));
    setHover(i);
    onHover?.(points[i]);
  };

  const handleLeave = () => {
    setHover(null);
    onHover?.(null);
  };

  const h = hover != null ? geometry.xy[hover] : null;

  return (
    <Box
      ref={boxRef}
      role="img"
      aria-label={label}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      sx={{ position: 'relative', height, touchAction: 'pan-y', cursor: onHover ? 'crosshair' : 'default', ...sx }}
    >
      <Box
        component="svg"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        sx={{ width: '100%', height: '100%', display: 'block' }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <Box
          component="path"
          d={geometry.area}
          fill={`url(#${gradientId})`}
          sx={{ animation: `pd-fade 900ms ${MOTION.easeOut} 500ms backwards` }}
        />
        <Box
          component="path"
          d={geometry.line}
          fill="none"
          stroke={color}
          strokeWidth="2.25"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          sx={{
            strokeDasharray: 1,
            strokeDashoffset: 1,
            animation: `pd-draw 1400ms ${MOTION.easeOut} 100ms forwards`,
          }}
        />
      </Box>

      {h && (
        <>
          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${(h.x / W) * 100}%`,
              width: '1px',
              bgcolor: 'text.disabled',
              opacity: 0.5,
              pointerEvents: 'none',
            }}
          />
          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              left: `${(h.x / W) * 100}%`,
              top: `${(h.y / H) * 100}%`,
              width: 12,
              height: 12,
              transform: 'translate(-50%, -50%)',
              borderRadius: '50%',
              bgcolor: 'background.paper',
              border: `3px solid ${color}`,
              boxShadow: `0 0 0 4px ${color}33`,
              pointerEvents: 'none',
            }}
          />
        </>
      )}
    </Box>
  );
}
