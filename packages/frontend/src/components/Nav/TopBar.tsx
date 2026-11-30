import MuiAppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import { alpha, useTheme } from '@mui/material/styles';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import * as React from 'react';
import { Link, useLocation } from 'react-router-dom';

import { Iconify } from '@/components/Iconify';
import MarketStatusChip from '@/components/MarketStatusChip';
import MockDataBadge from '@/components/MockDataBadge';
import { SearchTickerModal } from '@/components/SearchTickerModal';
import { useThemeMode } from '@/components/ThemeRegistry/ThemeModeContext';
import {
  FONT_SIZE,
  FONT_STACK_DISPLAY,
  MOTION,
  RADIUS,
  SURFACE,
  TOPBAR_HEIGHT,
} from '@/components/ThemeRegistry/tokens';
import LocalStorageArray from '@/utils/localStorageArray';

import BrandMark from './BrandMark';
import { useActiveNavItem } from './navModel';

function ThemeToggle() {
  const { mode, resolvedMode, setMode } = useThemeMode();

  // Cycles light → dark → system so every option is reachable in one control.
  const next = mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light';
  const icon =
    mode === 'system' ? 'tabler:device-desktop' : resolvedMode === 'dark' ? 'tabler:moon-stars' : 'tabler:sun-high';
  const labels = { light: 'Light', dark: 'Dark', system: 'System' } as const;

  return (
    <Tooltip title={`Theme: ${labels[mode]} — switch to ${labels[next]}`}>
      <IconButton
        onClick={() => setMode(next)}
        aria-label={`Theme: ${labels[mode]}. Switch to ${labels[next]}.`}
        sx={{ color: 'text.secondary', width: 40, height: 40 }}
      >
        <Iconify key={icon} icon={icon} width={19} sx={{ animation: `pd-spin-in ${MOTION.slow} ${MOTION.spring}` }} />
      </IconButton>
    </Tooltip>
  );
}

type TopBarProps = {
  isMobile: boolean;
  /** Space the desktop nav rail occupies on the left. */
  leftOffset: number;
};

export default function TopBar({ isMobile, leftOffset }: TopBarProps) {
  const theme = useTheme();
  const isLight = theme.palette.mode === 'light';
  const s = SURFACE[isLight ? 'light' : 'dark'];
  const page = useActiveNavItem();
  const { pathname, search } = useLocation();
  const symbol = pathname === '/research' ? new URLSearchParams(search).get('searchText')?.toUpperCase() : null;

  const [scrolled, setScrolled] = React.useState(false);
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const [showSearch, setShowSearch] = React.useState(false);
  const [searchHistory, setSearchHistory] = React.useState<Array<string> | null>(
    LocalStorageArray.getAll('searchText')
  );

  const refreshSearchHistory = React.useCallback(() => {
    setSearchHistory(LocalStorageArray.getAll('searchText'));
  }, []);

  const searchTriggerRef = React.useRef<HTMLButtonElement>(null);

  // The dialog hands focus back to whatever had it before opening; when that
  // was nothing (Ctrl+K from the page), land on the search trigger instead of
  // dropping keyboard users at the top of the document.
  const closeSearch = React.useCallback(() => {
    setShowSearch(false);
    window.setTimeout(() => {
      if (document.activeElement === document.body) searchTriggerRef.current?.focus();
    });
  }, []);

  const openSearch = React.useCallback(() => {
    refreshSearchHistory();
    setShowSearch(true);
  }, [refreshSearchHistory]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openSearch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openSearch]);

  return (
    <>
      <MuiAppBar
        position="fixed"
        elevation={0}
        sx={{
          // Clear until the page scrolls under it, then frosted — the bar only
          // asserts itself once there is something to separate from.
          bgcolor: scrolled ? alpha(s.canvas, isLight ? 0.8 : 0.72) : 'transparent',
          backdropFilter: scrolled ? 'blur(16px) saturate(1.3)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(16px) saturate(1.3)' : 'none',
          borderBottom: `1px solid ${scrolled ? s.border : 'transparent'}`,
          color: theme.palette.text.primary,
          left: isMobile ? 0 : leftOffset,
          width: 'auto',
          right: 0,
          transition: `left ${MOTION.slow} ${MOTION.easeOut}, background-color ${MOTION.normal} ${MOTION.easing}, border-color ${MOTION.normal} ${MOTION.easing}`,
        }}
      >
        <Toolbar
          sx={{
            minHeight: `${TOPBAR_HEIGHT}px !important`,
            gap: 1,
            px: isMobile ? '12px !important' : '12px !important',
            pr: isMobile ? '8px !important' : '20px !important',
          }}
        >
          {isMobile && (
            <Box component={Link} to="/dashboard" aria-label="Portfolio Dashboard home" sx={{ display: 'flex' }}>
              <BrandMark size={30} />
            </Box>
          )}

          {/* The page's H1 names it; the bar carries where it sits in the app. */}
          {/* On a phone the page's own heading names it until it scrolls away. */}
          {page && (!isMobile || scrolled) && (
            <Box
              key={page.href + (symbol ?? '')}
              sx={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 0.75,
                minWidth: 0,
                ml: isMobile ? 0.5 : 0.5,
                animation: `pd-fade ${MOTION.slow} ${MOTION.easeOut}`,
              }}
            >
              {!isMobile && (
                <Typography noWrap sx={{ fontSize: FONT_SIZE.sm, color: 'text.disabled' }}>
                  {page.section} /
                </Typography>
              )}
              <Typography
                noWrap
                sx={{
                  fontFamily: FONT_STACK_DISPLAY,
                  fontSize: isMobile ? '1rem' : FONT_SIZE.md,
                  fontWeight: 650,
                  letterSpacing: '-0.01em',
                }}
              >
                {symbol ?? page.text}
              </Typography>
            </Box>
          )}

          <Box sx={{ flexGrow: 1 }} />

          <MockDataBadge />

          {!isMobile && <MarketStatusChip />}

          {isMobile ? (
            <IconButton
              ref={searchTriggerRef}
              onClick={openSearch}
              aria-label="Search ticker"
              sx={{ color: 'text.secondary', width: 40, height: 40 }}
            >
              <Iconify icon="tabler:search" width={20} />
            </IconButton>
          ) : (
            <Button
              ref={searchTriggerRef}
              onClick={openSearch}
              startIcon={<Iconify icon="tabler:search" width={16} />}
              sx={{
                minWidth: { md: 220, lg: 300 },
                justifyContent: 'flex-start',
                gap: 0.5,
                px: 1.5,
                py: 0.75,
                borderRadius: `${RADIUS.pill}px`,
                border: `1px solid ${s.border}`,
                bgcolor: alpha(s.paper, isLight ? 0.9 : 0.7),
                boxShadow: s.highlight,
                color: 'text.disabled',
                fontWeight: 450,
                '&:hover': {
                  bgcolor: alpha(s.raised, 0.9),
                  borderColor: s.borderStrong,
                  color: 'text.secondary',
                },
              }}
            >
              Search a ticker
              <Box sx={{ flexGrow: 1 }} />
              <Box
                aria-hidden
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.25,
                  px: 0.75,
                  py: 0.125,
                  borderRadius: `${RADIUS.pill}px`,
                  border: `1px solid ${s.border}`,
                  fontSize: FONT_SIZE.micro,
                  opacity: 0.85,
                }}
              >
                <Iconify icon="tabler:command" width={11} />K
              </Box>
            </Button>
          )}

          <ThemeToggle />
        </Toolbar>
      </MuiAppBar>

      <SearchTickerModal
        refreshSearchHistory={refreshSearchHistory}
        searchHistory={searchHistory}
        isOpen={showSearch}
        onClose={closeSearch}
      />
    </>
  );
}
