import * as React from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, type SxProps, type Theme } from '@mui/material/styles';

import { Iconify } from '@/components/Iconify';
import { FONT_SIZE, FONT_STACK, MOTION, RADIUS } from '@/components/ThemeRegistry/tokens';

import Delta from './Delta';
import Sparkline from './Sparkline';

type StatTileProps = {
  label: string;
  value: React.ReactNode;
  /** Signed change rendered as a Delta beneath the value. */
  delta?: number | null;
  deltaFormat?: 'percent' | 'currency' | 'compactCurrency' | 'number';
  deltaDisplay?: string;
  hint?: string;
  icon?: string;
  trend?: number[];
  loading?: boolean;
  /** Emphasised variant for the single headline figure on a page. */
  emphasis?: boolean;
  onClick?: () => void;
  footer?: React.ReactNode;
  sx?: SxProps<Theme>;
};

/**
 * A single KPI. The value is the loudest element in the tile; the label is
 * quiet so a row of tiles scans as a row of numbers.
 */
export default function StatTile({
  label,
  value,
  delta,
  deltaFormat = 'percent',
  deltaDisplay,
  hint,
  icon,
  trend,
  loading,
  emphasis,
  onClick,
  footer,
  sx,
}: StatTileProps) {
  const interactive = !!onClick;

  const body = (
    <Stack spacing={emphasis ? 0.75 : 0.5} sx={{ minWidth: 0, width: '100%' }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 0.625, minWidth: 0 }}>
        {icon && (
          <Box
            aria-hidden
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 22,
              height: 22,
              borderRadius: `${RADIUS.sm}px`,
              bgcolor: 'action.hover',
              color: 'text.secondary',
              flexShrink: 0,
            }}
          >
            <Iconify icon={icon} width={13} />
          </Box>
        )}
        <Typography
          noWrap
          sx={{
            fontSize: FONT_SIZE.sm,
            fontWeight: 500,
            color: 'text.secondary',
            minWidth: 0,
          }}
        >
          {label}
        </Typography>
        {hint && (
          <Tooltip title={hint}>
            <Box sx={{ display: 'inline-flex', flexShrink: 0 }}>
              <Iconify
                icon="tabler:info-circle"
                width={13}
                sx={{ color: 'text.disabled' }}
                aria-label={hint}
                role="img"
              />
            </Box>
          </Tooltip>
        )}
      </Stack>

      {loading ? (
        <Skeleton variant="rounded" height={emphasis ? 46 : 26} width="65%" />
      ) : (
        <Typography
          data-numeric=""
          noWrap
          title={typeof value === 'string' ? value : undefined}
          sx={{
            // The headline tile is a quarter of the row on a laptop; scale with
            // the viewport there so a six-figure total isn't cut to "$147,20…".
            fontFamily: FONT_STACK,
            fontVariantNumeric: 'tabular-nums',
            fontSize: emphasis ? { xs: FONT_SIZE.hero, lg: `clamp(1.75rem, 2.2vw, ${FONT_SIZE.hero})` } : '1.5rem',
            fontWeight: 600,
            letterSpacing: emphasis ? '-0.045em' : '-0.03em',
            lineHeight: 1.05,
            color: 'text.primary',
          }}
        >
          {value}
        </Typography>
      )}

      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, justifyContent: 'space-between', minWidth: 0 }}>
        {loading ? (
          <Skeleton variant="rounded" height={14} width="35%" />
        ) : delta != null ? (
          <Delta value={delta} format={deltaFormat} display={deltaDisplay} size={emphasis ? 'medium' : 'small'} />
        ) : (
          <Box />
        )}
        {trend && trend.length > 1 && !loading && (
          <Sparkline data={trend} width={emphasis ? 104 : 76} height={emphasis ? 30 : 22} />
        )}
      </Stack>

      {footer && !loading && <Box sx={{ pt: 0.25 }}>{footer}</Box>}
    </Stack>
  );

  return (
    <Card
      {...(interactive
        ? { component: 'button' as const, type: 'button' as const, onClick, 'aria-label': `${label} — view details` }
        : {})}
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        textAlign: 'left',
        width: '100%',
        // Tiles sit in a row; equal height keeps their labels on one baseline
        // even when only some of them carry a delta or a footer.
        height: '100%',
        p: emphasis ? 2.5 : 2,
        font: 'inherit',
        color: 'inherit',
        ...(emphasis && {
          background: (t: Theme) =>
            `radial-gradient(120% 120% at 0% 0%, ${alpha(t.palette.primary.main, t.palette.mode === 'dark' ? 0.16 : 0.08)} 0%, transparent 60%), ${t.palette.background.paper}`,
        }),
        ...(interactive && {
          cursor: 'pointer',
          transition: `border-color ${MOTION.fast} ${MOTION.easing}, background-color ${MOTION.fast} ${MOTION.easing}`,
          '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' },
        }),
        ...sx,
      }}
    >
      {body}
    </Card>
  );
}
