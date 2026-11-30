import Box from '@mui/material/Box';
import { alpha, useTheme } from '@mui/material/styles';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Link, useLocation } from 'react-router-dom';

import { Iconify } from '@/components/Iconify';
import {
  BRAND,
  FONT_SIZE,
  FONT_STACK_DISPLAY,
  MOTION,
  RADIUS,
  RAIL_EXPANDED_WIDTH,
  RAIL_GAP,
  RAIL_WIDTH,
  SHADOW,
  SURFACE,
} from '@/components/ThemeRegistry/tokens';
import { NAV_SETTINGS_CONFIG, type NavItemConfig } from '@/config';

import BrandMark from './BrandMark';
import { isActiveHref, NAV_SECTIONS, useSlidingIndicator } from './navModel';
import PortfolioPulse from './PortfolioPulse';

type NavRailProps = {
  expanded: boolean;
  onToggle: () => void;
};

export const railOuterWidth = (expanded: boolean) => (expanded ? RAIL_EXPANDED_WIDTH : RAIL_WIDTH) + RAIL_GAP * 2;

function RailItem({ item, expanded, active }: { item: NavItemConfig; expanded: boolean; active: boolean }) {
  const theme = useTheme();
  const isLight = theme.palette.mode === 'light';
  const accent = isLight ? theme.palette.primary.dark : theme.palette.primary.light;
  const tooltip = expanded ? '' : item.description ? `${item.text}: ${item.description}` : item.text;

  return (
    <Tooltip title={tooltip} placement="right">
      <Box
        component={Link}
        to={item.href}
        data-active={active}
        aria-current={active ? 'page' : undefined}
        aria-label={expanded ? undefined : item.text}
        sx={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: expanded ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: expanded ? 'flex-start' : 'center',
          gap: expanded ? 1.5 : 0.375,
          mx: 1,
          px: expanded ? 1.5 : 0.5,
          py: expanded ? 0.875 : 0.875,
          minHeight: expanded ? 40 : 54,
          borderRadius: `${RADIUS.lg}px`,
          textDecoration: 'none',
          color: active ? 'text.primary' : 'text.secondary',
          transition: `color ${MOTION.fast} ${MOTION.easing}, background-color ${MOTION.fast} ${MOTION.easing}`,
          '&:hover': {
            color: 'text.primary',
            bgcolor: active ? 'transparent' : 'action.hover',
            '& .rail-icon': { transform: active ? 'none' : 'translateY(-1px) scale(1.08)' },
          },
          '&:focus-visible': { outlineOffset: '-2px' },
        }}
      >
        <Iconify
          className="rail-icon"
          icon={item.icon}
          width={expanded ? 20 : 22}
          aria-hidden
          sx={{
            flexShrink: 0,
            color: active ? accent : 'inherit',
            transition: `transform ${MOTION.normal} ${MOTION.spring}, color ${MOTION.fast} ${MOTION.easing}`,
          }}
        />
        <Typography
          noWrap
          sx={{
            fontSize: expanded ? FONT_SIZE.sm : '0.6875rem',
            fontWeight: active ? 600 : 500,
            letterSpacing: expanded ? '-0.005em' : '-0.01em',
            color: 'inherit',
            lineHeight: 1.2,
            maxWidth: '100%',
          }}
        >
          {expanded ? item.text : (item.shortText ?? item.text)}
        </Typography>
      </Box>
    </Tooltip>
  );
}

/**
 * The desktop navigation: a floating rail inset from the window edges. One
 * indicator slides between destinations on a spring, which is the app's
 * signature motion — everything else in the chrome stays still.
 */
export default function NavRail({ expanded, onToggle }: NavRailProps) {
  const theme = useTheme();
  const { pathname } = useLocation();
  const isLight = theme.palette.mode === 'light';
  const s = SURFACE[isLight ? 'light' : 'dark'];
  const { containerRef, rect } = useSlidingIndicator<HTMLDivElement>([pathname, expanded]);
  const width = expanded ? RAIL_EXPANDED_WIDTH : RAIL_WIDTH;

  return (
    <Box
      component="aside"
      sx={{
        position: 'fixed',
        zIndex: theme.zIndex.drawer,
        top: RAIL_GAP,
        bottom: RAIL_GAP,
        left: RAIL_GAP,
        width,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '22px',
        bgcolor: alpha(s.sunken, isLight ? 0.82 : 0.78),
        backdropFilter: 'blur(18px) saturate(1.4)',
        WebkitBackdropFilter: 'blur(18px) saturate(1.4)',
        border: `1px solid ${s.border}`,
        boxShadow: `${SHADOW[isLight ? 'light' : 'dark'].md}, ${s.highlight}`,
        overflow: 'hidden',
        transition: `width ${MOTION.slow} ${MOTION.easeOut}`,
      }}
    >
      <Box
        component={Link}
        to="/dashboard"
        aria-label="Portfolio Dashboard home"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: expanded ? 'flex-start' : 'center',
          gap: 1.25,
          px: expanded ? 2.25 : 0,
          height: 68,
          flexShrink: 0,
          textDecoration: 'none',
          color: 'text.primary',
        }}
      >
        <BrandMark size={34} />
        {expanded && (
          <Typography
            noWrap
            sx={{
              fontFamily: FONT_STACK_DISPLAY,
              fontSize: '1.125rem',
              fontWeight: 700,
              letterSpacing: '-0.03em',
              animation: `pd-fade ${MOTION.slow} ${MOTION.easeOut} 80ms backwards`,
            }}
          >
            Portfolio
          </Typography>
        )}
      </Box>

      <PortfolioPulse compact={!expanded} />

      <Box
        component="nav"
        aria-label="Main navigation"
        ref={containerRef}
        sx={{
          position: 'relative',
          flexGrow: 1,
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          pb: 1,
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
        }}
      >
        {rect && (
          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              zIndex: 0,
              left: rect.left,
              width: rect.width,
              top: rect.top,
              height: rect.height,
              borderRadius: `${RADIUS.lg}px`,
              bgcolor: alpha(theme.palette.primary.main, isLight ? 0.1 : 0.15),
              boxShadow: `inset 0 0 0 1px ${alpha(theme.palette.primary.main, isLight ? 0.18 : 0.28)}, 0 6px 18px ${alpha(BRAND.to, isLight ? 0.12 : 0.22)}`,
              transition: `top ${MOTION.slow} ${MOTION.spring}, height ${MOTION.slow} ${MOTION.spring}, width ${MOTION.normal} ${MOTION.easeOut}`,
              '&::before': {
                content: '""',
                position: 'absolute',
                left: -8,
                top: '24%',
                width: 4,
                height: '52%',
                borderRadius: '0 4px 4px 0',
                backgroundImage: BRAND.gradient,
                boxShadow: BRAND.glow,
              },
            }}
          />
        )}

        {NAV_SECTIONS.map(({ section, items }, index) => (
          <Box key={section} role="group" aria-label={section} sx={{ mt: index === 0 ? 0.5 : expanded ? 1.75 : 1 }}>
            {expanded ? (
              <Typography sx={{ px: 2.75, pb: 0.75, fontSize: FONT_SIZE.xs, fontWeight: 600, color: 'text.disabled' }}>
                {section}
              </Typography>
            ) : (
              index !== 0 && <Box aria-hidden sx={{ mx: 2.5, mb: 1, height: '1px', bgcolor: s.border }} />
            )}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
              {items.map((item) => (
                <RailItem key={item.href} item={item} expanded={expanded} active={isActiveHref(pathname, item.href)} />
              ))}
            </Box>
          </Box>
        ))}

        <Box sx={{ flexGrow: 1, minHeight: 12 }} />

        <RailItem
          item={NAV_SETTINGS_CONFIG}
          expanded={expanded}
          active={isActiveHref(pathname, NAV_SETTINGS_CONFIG.href)}
        />
      </Box>

      <Box sx={{ borderTop: `1px solid ${s.border}`, p: 1, flexShrink: 0 }}>
        <Tooltip title={expanded ? '' : 'Expand navigation'} placement="right">
          <Box
            component="button"
            type="button"
            onClick={onToggle}
            aria-label={expanded ? 'Collapse navigation' : 'Expand navigation'}
            aria-expanded={expanded}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: expanded ? 'flex-start' : 'center',
              gap: 1.25,
              width: '100%',
              px: expanded ? 1.5 : 0,
              py: 0.875,
              border: 0,
              borderRadius: `${RADIUS.md}px`,
              bgcolor: 'transparent',
              color: 'text.disabled',
              cursor: 'pointer',
              font: 'inherit',
              transition: `background-color ${MOTION.fast} ${MOTION.easing}, color ${MOTION.fast} ${MOTION.easing}`,
              '&:hover': { bgcolor: 'action.hover', color: 'text.secondary' },
            }}
          >
            <Iconify
              icon="tabler:chevrons-right"
              width={18}
              aria-hidden
              sx={{
                transform: expanded ? 'rotate(180deg)' : 'none',
                transition: `transform ${MOTION.slow} ${MOTION.spring}`,
              }}
            />
            {expanded && (
              <Typography sx={{ fontSize: FONT_SIZE.xs, fontWeight: 500, color: 'inherit' }}>Collapse</Typography>
            )}
          </Box>
        </Tooltip>
      </Box>
    </Box>
  );
}
