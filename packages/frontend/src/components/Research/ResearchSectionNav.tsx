import Box from '@mui/material/Box';
import { alpha, useTheme } from '@mui/material/styles';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import * as React from 'react';

import { SURFACE, TOPBAR_HEIGHT } from '@/components/ThemeRegistry/tokens';

export type ResearchSection = { id: string; label: string };

/** Scroll offset that clears the top bar and this nav when jumping to a section. */
export const SECTION_SCROLL_MARGIN = TOPBAR_HEIGHT + 64;

export function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

/**
 * A long page needs a table of contents. This one sticks under the top bar
 * and follows the reader: the section in view is the selected tab.
 */
export default function ResearchSectionNav({ sections }: { sections: ResearchSection[] }) {
  const theme = useTheme();
  const isLight = theme.palette.mode === 'light';
  const [active, setActive] = React.useState(sections[0]?.id ?? '');
  const clickedAt = React.useRef(0);

  React.useEffect(() => {
    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        // A click scrolls past other sections on the way; don't flicker the
        // indicator through each of them.
        if (Date.now() - clickedAt.current < 900) return;
        for (const entry of entries)
          visible.set(entry.target.id, entry.isIntersecting ? entry.boundingClientRect.top : Infinity);
        const next = sections.find((s) => (visible.get(s.id) ?? Infinity) !== Infinity);
        if (next) setActive(next.id);
      },
      { rootMargin: `-${SECTION_SCROLL_MARGIN}px 0px -55% 0px` }
    );
    for (const s of sections) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [sections]);

  return (
    <Box
      sx={{
        position: 'sticky',
        top: TOPBAR_HEIGHT + 4,
        zIndex: theme.zIndex.appBar - 1,
        borderRadius: '14px',
        px: 1,
        bgcolor: alpha(SURFACE[isLight ? 'light' : 'dark'].paper, isLight ? 0.85 : 0.78),
        backdropFilter: 'blur(14px) saturate(1.3)',
        WebkitBackdropFilter: 'blur(14px) saturate(1.3)',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Tabs
        value={active}
        onChange={(_e, id: string) => {
          clickedAt.current = Date.now();
          setActive(id);
          scrollToSection(id);
        }}
        variant="scrollable"
        scrollButtons={false}
        aria-label="Sections"
        sx={{ minHeight: 48, '& .MuiTab-root': { minHeight: 48 } }}
      >
        {sections.map((s) => (
          <Tab key={s.id} value={s.id} label={s.label} />
        ))}
      </Tabs>
    </Box>
  );
}
