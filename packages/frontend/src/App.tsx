import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import useMediaQuery from '@mui/material/useMediaQuery';
import * as React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';

import AuthGate from '@/components/AuthGate';
import ErrorBoundary from '@/components/ErrorBoundary';
import FloatingTools, { useAppPaneNarrow } from '@/components/FloatingTools';
import MobileTabBar from '@/components/Nav/MobileTabBar';
import NavRail, { railOuterWidth } from '@/components/Nav/NavRail';
import TopBar from '@/components/Nav/TopBar';
import PWAInstallPrompt from '@/components/PWAInstallPrompt';
import { useThemeMode } from '@/components/ThemeRegistry/ThemeModeContext';
import ThemeRegistry from '@/components/ThemeRegistry/ThemeRegistry';
import { MOTION, TABBAR_HEIGHT, TOPBAR_HEIGHT } from '@/components/ThemeRegistry/tokens';
import StateView from '@/components/ui/StateView';
import { NAV_CONFIG, NAV_SETTINGS_CONFIG } from '@/config';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { DashboardDataProvider } from '@/contexts/DashboardDataContext';
import { DemoModeProvider } from '@/contexts/DemoModeContext';
import { useIdleLock } from '@/hooks/useIdleLock';
import { resyncPush } from '@/utils/pushNotifications';

const Dashboard = React.lazy(() => import('@/pages/Dashboard'));
const Today = React.lazy(() => import('@/pages/Today'));
const Analytics = React.lazy(() => import('@/pages/Analytics'));
const Rebalance = React.lazy(() => import('@/pages/Rebalance'));
const Import = React.lazy(() => import('@/pages/Import'));
const Alerts = React.lazy(() => import('@/pages/Alerts'));
const Database = React.lazy(() => import('@/pages/Database'));
const IPOCalendar = React.lazy(() => import('@/pages/IPOCalendar'));
const IPODetail = React.lazy(() => import('@/pages/IPODetail'));
const Logs = React.lazy(() => import('@/pages/Logs'));
const Notifications = React.lazy(() => import('@/pages/Notifications'));
const Changelog = React.lazy(() => import('@/pages/Changelog'));
const Research = React.lazy(() => import('@/pages/Research'));
const Settings = React.lazy(() => import('@/pages/Settings'));

function IdleLockBinder() {
  const { status } = useAuth();
  useIdleLock({
    enabled: !!status?.enabled,
    idleTimeoutMinutes: status?.idleTimeoutMinutes ?? 0,
  });
  return null;
}

// Runs once the app is unlocked, so the device registration call carries the session token.
function PushResync() {
  React.useEffect(() => {
    resyncPush().catch((err) =>
      toast.error(err.message || 'Failed to re-register this device for phone notifications')
    );
  }, []);
  return null;
}

/** A route transition is a fast, bounded wait — a top progress bar reads as
 *  "loading" without the layout shift a full-page skeleton would cause. */
function RouteFallback() {
  return (
    <Box sx={{ position: 'fixed', top: TOPBAR_HEIGHT, left: 0, right: 0, zIndex: 1200 }} aria-busy="true">
      <LinearProgress sx={{ height: 2 }} />
    </Box>
  );
}

function NotFound() {
  const navigate = useNavigate();
  return (
    <StateView
      state="empty"
      icon="tabler:map-question"
      title="Page not found"
      message="This page doesn't exist. It may have moved, or the link is mistyped."
      minHeight={320}
      action={{ label: 'Go to Dashboard', onClick: () => navigate('/dashboard') }}
    />
  );
}

const APP_NAME = 'Portfolio Dashboard';

// Tabs, history and screen readers tell pages apart by the document title.
function useDocumentTitle() {
  const location = useLocation();
  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    const page = [...NAV_CONFIG, NAV_SETTINGS_CONFIG].find(
      (item) => location.pathname === item.href || location.pathname.startsWith(`${item.href}/`)
    );
    const symbol = location.pathname === '/research' ? params.get('searchText')?.toUpperCase() : null;
    const title = symbol ? `${symbol} · Research` : (page?.text ?? 'Page not found');
    document.title = `${title} · ${APP_NAME}`;
  }, [location.pathname, location.search]);
}

const STAGGER: Record<string, { animationDelay: string }> = Object.fromEntries(
  Array.from({ length: 8 }, (_, i) => [`& > * > *:nth-of-type(${i + 1})`, { animationDelay: `${i * 45}ms` }])
);

/**
 * The one orchestrated entrance: on each route change the page's sections
 * rise in sequence. Nothing else animates unprompted.
 */
function PageTransition({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  return (
    <Box
      key={location.pathname}
      sx={{
        animation: `pd-fade ${MOTION.slow} ${MOTION.easeOut} backwards`,
        '& > * > *': { animation: `pd-rise 520ms ${MOTION.easeOut} backwards` },
        ...STAGGER,
      }}
    >
      {children}
    </Box>
  );
}

function AppShell() {
  // Stored as "collapsed" for continuity with the old sidebar's setting.
  const [expanded, setExpanded] = React.useState(() => localStorage.getItem('nav_collapsed') === 'false');
  const narrowPane = useAppPaneNarrow();
  const isMobile = useMediaQuery('(max-width: 899.95px)') || narrowPane;
  const location = useLocation();
  // A new key rebuilds the page. Research must start over for each symbol, but
  // other pages keep their search text in the URL, and rebuilding one while the
  // user types closes the phone keyboard.
  const pageKey = location.pathname === '/research' ? location.pathname + location.search : location.pathname;
  useDocumentTitle();

  const handleToggle = () => {
    setExpanded((prev) => {
      const next = !prev;
      localStorage.setItem('nav_collapsed', String(!next));
      return next;
    });
  };

  const railWidth = railOuterWidth(expanded);

  // Floating controls pinned to the bottom edge (the tools dial, toasts) read
  // this to clear the phone tab bar.
  React.useEffect(() => {
    document.documentElement.style.setProperty('--pd-tabbar', isMobile ? `${TABBAR_HEIGHT + 10}px` : '0px');
  }, [isMobile]);

  return (
    <>
      <IdleLockBinder />

      {/* eslint-disable-next-line jsx-a11y/anchor-is-valid */}
      <a className="skip-to-content" href="#main-content">
        Skip to content
      </a>

      {isMobile ? <MobileTabBar /> : <NavRail expanded={expanded} onToggle={handleToggle} />}

      <TopBar isMobile={isMobile} leftOffset={railWidth} />

      <Box
        component="main"
        id="main-content"
        tabIndex={-1}
        sx={{
          flexGrow: 1,
          minWidth: 0,
          bgcolor: 'background.default',
          ml: isMobile ? 0 : `${railWidth}px`,
          mt: `${TOPBAR_HEIGHT}px`,
          px: { xs: 1.5, sm: 2, lg: 3 },
          pl: { md: isMobile ? undefined : 1 },
          pt: { xs: 1, sm: 1.5 },
          pb: isMobile ? `calc(${TABBAR_HEIGHT + 28}px + env(safe-area-inset-bottom))` : 4,
          transition: `margin-left ${MOTION.slow} ${MOTION.easeOut}`,
          outline: 'none',
        }}
      >
        <ErrorBoundary key={pageKey}>
          <React.Suspense fallback={<RouteFallback />}>
            <PageTransition>
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/today" element={<Today />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/rebalance" element={<Rebalance />} />
                <Route path="/alerts" element={<Alerts />} />
                <Route path="/import" element={<Import />} />
                <Route path="/database" element={<Database />} />
                <Route path="/ipo-calendar" element={<IPOCalendar />} />
                <Route path="/ipo-calendar/:id" element={<IPODetail />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/logs" element={<Logs />} />
                <Route path="/changelog" element={<Changelog />} />
                <Route path="/research" element={<Research />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </PageTransition>
          </React.Suspense>
        </ErrorBoundary>
      </Box>
    </>
  );
}

/** Toasts inherit the app's light/dark choice rather than being pinned dark. */
function Toasts() {
  const { resolvedMode } = useThemeMode();
  return (
    <ToastContainer
      position="bottom-right"
      autoClose={5000}
      hideProgressBar={false}
      newestOnTop={false}
      closeOnClick={false}
      rtl={false}
      pauseOnFocusLoss
      draggable={false}
      pauseOnHover
      theme={resolvedMode}
      stacked
      // Clears the floating request monitor button in the same corner.
      style={{ bottom: 'calc(88px + var(--pd-tabbar, 0px) + env(safe-area-inset-bottom))' }}
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeRegistry>
        <AuthProvider>
          <DemoModeProvider>
            <AuthGate>
              <PushResync />
              <DashboardDataProvider>
                <FloatingTools>
                  <AppShell />
                </FloatingTools>
              </DashboardDataProvider>
            </AuthGate>

            <PWAInstallPrompt />
            <Toasts />
          </DemoModeProvider>
        </AuthProvider>
      </ThemeRegistry>
    </BrowserRouter>
  );
}
