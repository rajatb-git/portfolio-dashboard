import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import { alpha, useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import * as React from 'react';
import { Link, useLocation } from 'react-router-dom';

import { Iconify } from '@/components/Iconify';
import {
  BRAND,
  FONT_SIZE,
  FONT_STACK_DISPLAY,
  MOTION,
  RADIUS,
  SHADOW,
  SURFACE,
  TABBAR_HEIGHT,
} from '@/components/ThemeRegistry/tokens';
import { NAV_CONFIG, NAV_MOBILE_PRIMARY, NAV_SETTINGS_CONFIG, type NavItemConfig } from '@/config';

import { isActiveHref, NAV_SECTIONS, useSlidingIndicator } from './navModel';
import PortfolioPulse from './PortfolioPulse';

const PRIMARY = NAV_MOBILE_PRIMARY.map((href) => NAV_CONFIG.find((n) => n.href === href)).filter(
  (n): n is NavItemConfig => !!n
);

type TabButtonProps = {
  icon: string;
  label: string;
  active: boolean;
  to?: string;
  onClick?: () => void;
  expanded?: boolean;
};

function TabButton({ icon, label, active, to, onClick, expanded }: TabButtonProps) {
  const theme = useTheme();
  const accent = theme.palette.mode === 'light' ? theme.palette.primary.dark : theme.palette.primary.light;
  return (
    <Box
      data-active={active}
      {...(to
        ? { component: Link, to, 'aria-current': active ? ('page' as const) : undefined }
        : {
            component: 'button',
            type: 'button',
            onClick,
            'aria-haspopup': 'dialog' as const,
            'aria-expanded': expanded,
          })}
      sx={{
        position: 'relative',
        zIndex: 1,
        flex: '1 1 0',
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 0.25,
        height: TABBAR_HEIGHT - 16,
        border: 0,
        bgcolor: 'transparent',
        font: 'inherit',
        cursor: 'pointer',
        textDecoration: 'none',
        borderRadius: `${RADIUS.lg}px`,
        color: active ? accent : 'text.secondary',
        transition: `color ${MOTION.fast} ${MOTION.easing}`,
        '&:active .tab-icon': { transform: 'scale(0.88)' },
      }}
    >
      <Iconify
        className="tab-icon"
        icon={icon}
        width={22}
        aria-hidden
        sx={{ transition: `transform ${MOTION.normal} ${MOTION.spring}` }}
      />
      <Typography noWrap sx={{ fontSize: '0.6875rem', fontWeight: active ? 650 : 500, color: 'inherit' }}>
        {label}
      </Typography>
    </Box>
  );
}

/** Phone navigation: four destinations in thumb reach, the rest one tap away under More. */
export default function MobileTabBar() {
  const theme = useTheme();
  const { pathname, search } = useLocation();
  const isLight = theme.palette.mode === 'light';
  const s = SURFACE[isLight ? 'light' : 'dark'];
  const [moreOpen, setMoreOpen] = React.useState(false);
  const inPrimary = PRIMARY.some((item) => isActiveHref(pathname, item.href));
  const { containerRef, rect } = useSlidingIndicator<HTMLDivElement>([pathname, moreOpen]);

  React.useEffect(() => setMoreOpen(false), [pathname, search]);

  return (
    <>
      <Box
        component="nav"
        aria-label="Main navigation"
        sx={{
          position: 'fixed',
          zIndex: theme.zIndex.appBar,
          left: 10,
          right: 10,
          bottom: 'calc(10px + env(safe-area-inset-bottom))',
          borderRadius: '20px',
          bgcolor: alpha(s.sunken, isLight ? 0.86 : 0.82),
          backdropFilter: 'blur(18px) saturate(1.4)',
          WebkitBackdropFilter: 'blur(18px) saturate(1.4)',
          border: `1px solid ${s.border}`,
          boxShadow: `${SHADOW[isLight ? 'light' : 'dark'].lg}, ${s.highlight}`,
        }}
      >
        <Box ref={containerRef} sx={{ position: 'relative', display: 'flex', p: 1, gap: 0.5 }}>
          {rect && (
            <Box
              aria-hidden
              sx={{
                position: 'absolute',
                left: rect.left,
                top: rect.top,
                width: rect.width,
                height: rect.height,
                borderRadius: `${RADIUS.lg}px`,
                bgcolor: alpha(theme.palette.primary.main, isLight ? 0.1 : 0.16),
                transition: `left ${MOTION.slow} ${MOTION.spring}, width ${MOTION.slow} ${MOTION.spring}`,
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  top: -8,
                  left: '50%',
                  width: 22,
                  height: 3,
                  transform: 'translateX(-50%)',
                  borderRadius: '0 0 3px 3px',
                  backgroundImage: BRAND.gradient,
                  boxShadow: BRAND.glow,
                },
              }}
            />
          )}
          {PRIMARY.map((item) => (
            <TabButton
              key={item.href}
              to={item.href}
              icon={item.icon}
              label={item.text}
              active={isActiveHref(pathname, item.href)}
            />
          ))}
          <TabButton
            icon="tabler:layout-grid-add"
            label="More"
            active={moreOpen || !inPrimary}
            expanded={moreOpen}
            onClick={() => setMoreOpen(true)}
          />
        </Box>
      </Box>

      <Drawer
        anchor="bottom"
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        slotProps={{
          paper: {
            sx: {
              borderRadius: '24px 24px 0 0',
              maxHeight: '86vh',
              pb: 'calc(16px + env(safe-area-inset-bottom))',
              bgcolor: 'background.paper',
              borderTop: `1px solid ${s.borderStrong}`,
            },
          },
        }}
      >
        <Box sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: s.borderStrong, mx: 'auto', mt: 1.25, mb: 1.5 }} />
        <Typography
          sx={{
            px: 2.5,
            mb: 1.5,
            fontFamily: FONT_STACK_DISPLAY,
            fontSize: '1.25rem',
            fontWeight: 700,
            letterSpacing: '-0.02em',
          }}
        >
          Go to
        </Typography>
        <PortfolioPulse compact={false} />
        {NAV_SECTIONS.map(({ section, items }) => (
          <Box key={section} sx={{ px: 1.5, mb: 1.5 }}>
            <Typography sx={{ px: 1, mb: 0.75, fontSize: FONT_SIZE.xs, fontWeight: 600, color: 'text.disabled' }}>
              {section}
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1 }}>
              {[...items, ...(section === 'Manage' ? [NAV_SETTINGS_CONFIG] : [])].map((item, i) => {
                const active = isActiveHref(pathname, item.href);
                return (
                  <Box
                    key={item.href}
                    component={Link}
                    to={item.href}
                    aria-current={active ? 'page' : undefined}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.25,
                      p: 1.25,
                      borderRadius: `${RADIUS.lg}px`,
                      textDecoration: 'none',
                      color: active ? 'primary.main' : 'text.primary',
                      bgcolor: active ? alpha(theme.palette.primary.main, 0.12) : s.hover,
                      border: `1px solid ${active ? alpha(theme.palette.primary.main, 0.3) : 'transparent'}`,
                      animation: `pd-rise ${MOTION.slow} ${MOTION.easeOut} ${i * 30}ms backwards`,
                    }}
                  >
                    <Iconify icon={item.icon} width={20} aria-hidden />
                    <Typography noWrap sx={{ fontSize: FONT_SIZE.sm, fontWeight: 600, color: 'inherit' }}>
                      {item.text}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </Box>
        ))}
      </Drawer>
    </>
  );
}
