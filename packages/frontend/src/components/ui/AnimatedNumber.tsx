import Box from '@mui/material/Box';
import type { SxProps, Theme } from '@mui/material/styles';
import * as React from 'react';

type AnimatedNumberProps = {
  value: number | null | undefined;
  format: (value: number) => string;
  /** Shown while `value` is missing. */
  placeholder?: string;
  duration?: number;
  /** Tint the figure green/red for a moment when a later value arrives. */
  flash?: boolean;
  component?: React.ElementType;
  sx?: SxProps<Theme>;
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));

/**
 * A figure that counts to its new value instead of jumping. The first render
 * counts up from zero so a page's anchor number lands with the page; later
 * changes tween from the previous value, which is what makes a live quote
 * read as live.
 */
export default function AnimatedNumber({
  value,
  format,
  placeholder = '—',
  duration = 900,
  flash = false,
  component = 'span',
  sx,
}: AnimatedNumberProps) {
  const [shown, setShown] = React.useState<number | null>(value ?? null);
  const [flashDir, setFlashDir] = React.useState<{ dir: 'up' | 'down'; key: number } | null>(null);
  const previous = React.useRef<number | null>(null);
  const frame = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (value == null || Number.isNaN(value)) {
      setShown(null);
      return;
    }

    const from = previous.current;
    previous.current = value;

    if (flash && from != null && from !== value) {
      setFlashDir({ dir: value > from ? 'up' : 'down', key: Date.now() });
    }

    if (prefersReducedMotion() || from === value || duration <= 0) {
      setShown(value);
      return;
    }

    const start = from ?? 0;
    const began = performance.now();
    const length = from == null ? duration : duration * 0.6;

    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / length);
      setShown(start + (value - start) * easeOutExpo(t));
      if (t < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);

    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [value, duration, flash]);

  return (
    <Box
      component={component}
      data-numeric=""
      key={flashDir?.key}
      sx={{
        borderRadius: '6px',
        ...(flashDir && { animation: `pd-flash-${flashDir.dir} 1.4s ease-out` }),
        ...sx,
      }}
    >
      {shown == null ? placeholder : format(shown)}
    </Box>
  );
}
