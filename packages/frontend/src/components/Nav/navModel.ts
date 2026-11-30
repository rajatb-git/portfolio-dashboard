import * as React from 'react';
import { useLocation } from 'react-router-dom';

import { NAV_CONFIG, NAV_SETTINGS_CONFIG, type NavItemConfig } from '@/config';

export type NavSection = { section: string; items: NavItemConfig[] };

export const NAV_SECTIONS: NavSection[] = NAV_CONFIG.reduce<NavSection[]>((acc, item) => {
  const last = acc[acc.length - 1];
  if (last && last.section === item.section) last.items.push(item);
  else acc.push({ section: item.section, items: [item] });
  return acc;
}, []);

const ALL_NAV: NavItemConfig[] = [...NAV_CONFIG, NAV_SETTINGS_CONFIG];

export const isActiveHref = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** The nav entry for the current route — `/ipo-calendar/:id` keeps IPO Calendar lit. */
export function useActiveNavItem(): NavItemConfig | undefined {
  const { pathname } = useLocation();
  return React.useMemo(() => ALL_NAV.find((n) => isActiveHref(pathname, n.href)), [pathname]);
}

/**
 * Positions a single indicator over whichever child carries `data-active`.
 * One element sliding between items is what makes a selection change read as
 * movement rather than as two unrelated repaints.
 */
export function useSlidingIndicator<T extends HTMLElement>(deps: React.DependencyList) {
  const containerRef = React.useRef<T>(null);
  const [rect, setRect] = React.useState<{ top: number; left: number; width: number; height: number } | null>(null);

  const measure = React.useCallback(() => {
    const el = containerRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    setRect(el ? { top: el.offsetTop, left: el.offsetLeft, width: el.offsetWidth, height: el.offsetHeight } : null);
  }, []);

  React.useLayoutEffect(measure, deps);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [measure]);

  return { containerRef, rect };
}
