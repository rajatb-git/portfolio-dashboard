import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import * as React from 'react';
import { Link } from 'react-router-dom';

import { FONT_SIZE, FONT_STACK, MOTION, RADIUS } from '@/components/ThemeRegistry/tokens';
import AnimatedNumber from '@/components/ui/AnimatedNumber';
import Delta from '@/components/ui/Delta';
import { useSentiment } from '@/components/ui/useSentiment';
import { useDashboardData } from '@/contexts/DashboardDataContext';
import { fnCurrency, fnShortenCurrency } from '@/utils/formatNumber';

function usePortfolioDay() {
  const { dashboardData, isLoading } = useDashboardData();
  return React.useMemo(() => {
    let value = 0;
    let dayGL = 0;
    for (const h of dashboardData) {
      value += h.marketValue || 0;
      const pct = h.percentChange || 0;
      if (h.marketValue && pct > -100) dayGL += h.marketValue - h.marketValue / (1 + pct / 100);
    }
    const base = value - dayGL;
    return {
      isLoading: isLoading && dashboardData.length === 0,
      hasData: dashboardData.length > 0,
      value,
      dayGL,
      // A fraction, as fnPercent expects.
      dayPct: base > 0 ? dayGL / base : 0,
    };
  }, [dashboardData, isLoading]);
}

/**
 * The portfolio's day at the top of the nav, so it is in view on every page.
 * It links to Today, which explains the number.
 */
export default function PortfolioPulse({ compact }: { compact: boolean }) {
  const day = usePortfolioDay();
  const tone = useSentiment(day.dayGL);

  if (!day.isLoading && !day.hasData) return null;

  const label = `Portfolio ${fnCurrency(day.value)}, ${day.dayGL >= 0 ? 'up' : 'down'} ${fnCurrency(Math.abs(day.dayGL))} today. Open Today.`;

  return (
    <Tooltip title={compact ? `${fnCurrency(day.value)}, ${fnShortenCurrency(day.dayGL)} today` : ''} placement="right">
      <Box
        component={Link}
        to="/today"
        aria-label={label}
        sx={{
          display: 'block',
          mx: compact ? 1 : 1.5,
          mb: 1,
          px: compact ? 0.5 : 1.5,
          py: compact ? 0.875 : 1.25,
          borderRadius: `${RADIUS.lg}px`,
          textDecoration: 'none',
          color: 'inherit',
          textAlign: compact ? 'center' : 'left',
          bgcolor: tone.bg,
          border: `1px solid ${tone.border}`,
          position: 'relative',
          overflow: 'hidden',
          transition: `background-color ${MOTION.normal} ${MOTION.easing}, transform ${MOTION.fast} ${MOTION.easing}`,
          '&:hover': { transform: 'translateY(-1px)' },
        }}
      >
        {day.isLoading ? (
          <Skeleton variant="text" height={compact ? 18 : 40} />
        ) : compact ? (
          <Delta value={day.dayPct} size="micro" sx={{ justifyContent: 'center' }} />
        ) : (
          <>
            <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary', lineHeight: 1.2 }}>
              Your portfolio today
            </Typography>
            <AnimatedNumber
              value={day.value}
              format={fnCurrency}
              flash
              sx={{
                display: 'block',
                fontFamily: FONT_STACK,
                fontVariantNumeric: 'tabular-nums',
                fontSize: '1.25rem',
                fontWeight: 600,
                letterSpacing: '-0.03em',
                lineHeight: 1.35,
                color: 'text.primary',
              }}
            />
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Delta value={day.dayGL} format="currency" size="small" />
              <Delta value={day.dayPct} size="small" showIcon={false} sx={{ opacity: 0.8 }} />
            </Box>
          </>
        )}
      </Box>
    </Tooltip>
  );
}
