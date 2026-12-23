import Box from '@mui/material/Box';
import Fab from '@mui/material/Fab';
import { useTheme } from '@mui/material/styles';
import Tooltip from '@mui/material/Tooltip';
import useMediaQuery from '@mui/material/useMediaQuery';
import * as React from 'react';

import { Iconify } from '@/components/Iconify';
import { BRAND, MOTION, SHADOW } from '@/components/ThemeRegistry/tokens';

import RequestMonitor from './RequestMonitor';

const MONITOR_OPEN_KEY = 'debug_monitor_open';
const SPLIT_KEY = 'debug_monitor_split';
const NARROW_PANE_PX = 900;
const MIN_SPLIT = 0.25;
const MAX_SPLIT = 0.8;

const AppPaneContext = React.createContext(false);

/** True when the app shares the screen with the monitor and its pane is too narrow for the permanent sidebar. */
export const useAppPaneNarrow = () => React.useContext(AppPaneContext);

const readStored = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeStored = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Remembering layout is a convenience; private mode can refuse it.
  }
};

function SplitHandle({
  vertical,
  split,
  onChange,
  containerRef,
}: {
  vertical: boolean;
  split: number;
  onChange: (split: number) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const theme = useTheme();
  const [dragging, setDragging] = React.useState(false);
  const clamp = (v: number) => Math.min(MAX_SPLIT, Math.max(MIN_SPLIT, v));

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    onChange(clamp(vertical ? (e.clientY - rect.top) / rect.height : (e.clientX - rect.left) / rect.width));
  };

  return (
    <Box
      role="separator"
      tabIndex={0}
      aria-orientation={vertical ? 'horizontal' : 'vertical'}
      aria-label="Resize the app and the request monitor"
      aria-valuenow={Math.round(split * 100)}
      aria-valuemin={MIN_SPLIT * 100}
      aria-valuemax={MAX_SPLIT * 100}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
      }}
      onPointerMove={onPointerMove}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
      onKeyDown={(e) => {
        const back = vertical ? 'ArrowUp' : 'ArrowLeft';
        const forward = vertical ? 'ArrowDown' : 'ArrowRight';
        if (e.key === back || e.key === forward) {
          e.preventDefault();
          onChange(clamp(split + (e.key === forward ? 0.05 : -0.05)));
        }
      }}
      sx={{
        flex: '0 0 auto',
        position: 'relative',
        zIndex: 2,
        display: 'grid',
        placeItems: 'center',
        touchAction: 'none',
        userSelect: 'none',
        bgcolor: 'background.default',
        cursor: vertical ? 'row-resize' : 'col-resize',
        ...(vertical
          ? {
              height: 18,
              borderTop: `1px solid ${theme.palette.divider}`,
              borderBottom: `1px solid ${theme.palette.divider}`,
            }
          : {
              width: 9,
              borderLeft: `1px solid ${theme.palette.divider}`,
              borderRight: `1px solid ${theme.palette.divider}`,
            }),
        '&:focus-visible': { outline: `2px solid ${theme.palette.primary.main}`, outlineOffset: -2 },
        '&::after': {
          content: '""',
          borderRadius: 4,
          bgcolor: dragging ? 'primary.main' : 'text.disabled',
          opacity: dragging ? 1 : 0.5,
          transition: `background-color ${MOTION.fast}, opacity ${MOTION.fast}`,
          ...(vertical ? { width: 36, height: 4 } : { width: 3, height: 36 }),
        },
        '&:hover::after': { opacity: 1 },
      }}
    />
  );
}

function MonitorButton({ monitorOpen, onToggle }: { monitorOpen: boolean; onToggle: () => void }) {
  const theme = useTheme();
  const mode = theme.palette.mode;
  const label = monitorOpen ? 'Close request monitor' : 'Open request monitor';

  return (
    <Tooltip title={label} placement="left">
      <Fab
        aria-label={label}
        onClick={onToggle}
        sx={{
          position: 'fixed',
          right: { xs: 16, sm: 24 },
          bottom: {
            xs: 'calc(16px + var(--pd-tabbar, 0px) + env(safe-area-inset-bottom))',
            sm: 'calc(24px + var(--pd-tabbar, 0px))',
          },
          zIndex: theme.zIndex.appBar + 5,
          background: BRAND.gradient,
          color: '#fff',
          boxShadow: `${SHADOW[mode].md}, ${BRAND.glow}`,
          '&:hover': { background: BRAND.gradient, filter: 'brightness(1.08)' },
        }}
      >
        <Iconify icon={monitorOpen ? 'tabler:layout-sidebar-right-collapse' : 'tabler:activity'} width={24} />
      </Fab>
    </Tooltip>
  );
}

/**
 * Wraps the app shell. With the monitor closed it adds nothing to the layout;
 * with it open the app moves into its own pane. The pane carries a transform,
 * which makes it the containing block for the shell's fixed top bar and
 * sidebar, so they stay inside their half without knowing about the split.
 */
export default function FloatingTools({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const stacked = useMediaQuery(theme.breakpoints.down('md'));
  const [monitorOpen, setMonitorOpen] = React.useState(() => readStored(MONITOR_OPEN_KEY) === 'true');
  const [split, setSplit] = React.useState(() => {
    const stored = Number(readStored(SPLIT_KEY));
    return stored >= MIN_SPLIT && stored <= MAX_SPLIT ? stored : stacked ? 0.55 : 0.6;
  });
  const [narrow, setNarrow] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const paneRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const pane = paneRef.current;
    if (!monitorOpen || !pane) {
      setNarrow(false);
      return;
    }
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < NARROW_PANE_PX));
    observer.observe(pane);
    return () => observer.disconnect();
  }, [monitorOpen]);

  const toggleMonitor = () => {
    setMonitorOpen((prev) => {
      writeStored(MONITOR_OPEN_KEY, String(!prev));
      return !prev;
    });
  };

  const changeSplit = (next: number) => {
    setSplit(next);
    writeStored(SPLIT_KEY, String(next));
  };

  const appBasis = `${(split * 100).toFixed(2)}%`;

  return (
    <AppPaneContext.Provider value={narrow}>
      <Box
        ref={containerRef}
        sx={
          monitorOpen
            ? {
                position: 'fixed',
                inset: 0,
                height: '100dvh',
                display: 'flex',
                flexDirection: stacked ? 'column' : 'row',
                bgcolor: 'background.default',
              }
            : undefined
        }
      >
        <Box
          ref={paneRef}
          sx={
            monitorOpen
              ? {
                  flex: `0 0 ${appBasis}`,
                  minWidth: 0,
                  minHeight: 0,
                  position: 'relative',
                  overflow: 'auto',
                  transform: 'translateZ(0)',
                  overscrollBehavior: 'contain',
                }
              : undefined
          }
        >
          {children}
          <MonitorButton monitorOpen={monitorOpen} onToggle={toggleMonitor} />
        </Box>

        {monitorOpen && (
          <>
            <SplitHandle vertical={stacked} split={split} onChange={changeSplit} containerRef={containerRef} />
            <Box
              sx={{
                flex: '1 1 0',
                minWidth: 0,
                minHeight: 0,
                pb: stacked ? 'env(safe-area-inset-bottom)' : 0,
                bgcolor: 'background.default',
              }}
            >
              <RequestMonitor onClose={toggleMonitor} />
            </Box>
          </>
        )}
      </Box>
    </AppPaneContext.Provider>
  );
}
