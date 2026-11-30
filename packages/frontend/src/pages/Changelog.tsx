import * as React from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Typography, { type TypographyProps } from '@mui/material/Typography';
import moment from 'moment';

import PageHeader from '@/components/ui/PageHeader';
import {
  BRAND,
  FONT_SIZE,
  FONT_STACK_DISPLAY,
  FONT_STACK_MONO,
  TOPBAR_HEIGHT,
} from '@/components/ThemeRegistry/tokens';
import { parseChangelog } from '@/utils/parseChangelog';

const SECTION_TONE: Record<string, string> = {
  Added: 'var(--pd-up)',
  Fixed: 'var(--pd-accent)',
  Changed: 'var(--pd-ai)',
  Deprecated: 'var(--pd-warn)',
  Removed: 'var(--pd-down)',
  Security: 'var(--pd-down)',
};

/** Renders `**bold**` and `` `code` `` spans from a changelog bullet as MUI-styled inline nodes. */
function renderInline(text: string): React.ReactNode {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <Box key={i} component="strong" sx={{ fontWeight: 700, color: 'text.primary' }}>
          {part.slice(2, -2)}
        </Box>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <Box
          key={i}
          component="code"
          sx={{
            fontFamily: FONT_STACK_MONO,
            fontSize: '0.85em',
            bgcolor: 'action.hover',
            px: 0.5,
            py: 0.125,
            borderRadius: 0.5,
          }}
        >
          {part.slice(1, -1)}
        </Box>
      );
    }
    return part;
  });
}

const ListItemText = (props: TypographyProps) => (
  <Typography component="li" sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary', lineHeight: 1.65 }} {...props} />
);

/**
 * Releases as a timeline: the version and date sit in a rail that sticks while
 * you read that release's notes, so you always know which one you're in.
 */
export default function Changelog() {
  const releases = React.useMemo(() => parseChangelog(__CHANGELOG__), []);

  return (
    <>
      <PageHeader title="Changelog" subtitle={`You're on version ${__APP_VERSION__}. What changed in each release.`} />

      <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, maxWidth: 980 }}>
        {releases.map((release, index) => (
          <Box
            component="li"
            key={release.version}
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '200px minmax(0, 1fr)' },
              columnGap: 4,
              position: 'relative',
              pb: index < releases.length - 1 ? 5 : 0,
            }}
          >
            <Box
              sx={{
                position: { md: 'sticky' },
                top: { md: TOPBAR_HEIGHT + 16 },
                alignSelf: 'start',
                display: 'flex',
                gap: 1.5,
                mb: { xs: 2, md: 0 },
              }}
            >
              <Box sx={{ position: 'relative', pt: 1 }}>
                <Box
                  sx={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    backgroundImage: index === 0 ? BRAND.gradient : 'none',
                    bgcolor: index === 0 ? undefined : 'background.paper',
                    border: index === 0 ? 0 : '2px solid',
                    borderColor: 'text.disabled',
                    boxShadow: index === 0 ? BRAND.glow : 'none',
                  }}
                />
              </Box>
              <Box>
                <Typography
                  component="h2"
                  sx={{
                    fontFamily: FONT_STACK_DISPLAY,
                    fontSize: '1.75rem',
                    fontWeight: 750,
                    letterSpacing: '-0.04em',
                    lineHeight: 1.1,
                  }}
                >
                  {release.version}
                </Typography>
                <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary', mt: 0.5 }}>
                  {moment(release.date, 'YYYY-MM-DD').format('MMMM D, YYYY')}
                </Typography>
                {release.version === __APP_VERSION__ && (
                  <Typography sx={{ fontSize: FONT_SIZE.xs, fontWeight: 600, color: 'primary.main', mt: 0.75 }}>
                    Installed
                  </Typography>
                )}
              </Box>
            </Box>

            {index < releases.length - 1 && (
              <Box
                aria-hidden
                sx={{
                  display: { xs: 'none', md: 'block' },
                  position: 'absolute',
                  left: 5,
                  top: 26,
                  bottom: 0,
                  width: 2,
                  borderRadius: 1,
                  bgcolor: 'divider',
                }}
              />
            )}

            <Card sx={{ p: { xs: 2, sm: 3 } }}>
              <Stack spacing={3}>
                {release.sections.map((section) => (
                  <Box key={section.type}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.25 }}>
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: '2px',
                          bgcolor: SECTION_TONE[section.type] ?? 'text.disabled',
                        }}
                      />
                      <Typography
                        component="h3"
                        sx={{
                          fontFamily: FONT_STACK_DISPLAY,
                          fontSize: '1rem',
                          fontWeight: 700,
                          letterSpacing: '-0.015em',
                        }}
                      >
                        {section.type}
                      </Typography>
                    </Stack>
                    <Box
                      component="ul"
                      sx={{ m: 0, pl: 2.5, display: 'flex', flexDirection: 'column', gap: 1, maxWidth: '78ch' }}
                    >
                      {section.items.map((item, i) => (
                        <ListItemText key={i}>{renderInline(item)}</ListItemText>
                      ))}
                    </Box>
                  </Box>
                ))}
              </Stack>
            </Card>
          </Box>
        ))}
      </Box>
    </>
  );
}
