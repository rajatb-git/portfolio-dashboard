import * as React from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';

import { Iconify } from '@/components/Iconify';
import { FONT_SIZE, FONT_STACK_DISPLAY, RADIUS } from '@/components/ThemeRegistry/tokens';

type PanelProps = {
  title?: React.ReactNode;
  /** Small kicker above the title. */
  eyebrow?: string;
  subtitle?: React.ReactNode;
  icon?: string;
  /** Right-aligned controls in the header row. */
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  /** Removes body padding — use when the body is a table or chart. */
  flush?: boolean;
  dense?: boolean;
  children?: React.ReactNode;
  sx?: SxProps<Theme>;
  bodySx?: SxProps<Theme>;
};

/**
 * The app's one container. Every card-shaped surface goes through this so
 * header rhythm, border treatment and padding stay identical everywhere.
 */
export default function Panel({
  title,
  eyebrow,
  subtitle,
  icon,
  actions,
  footer,
  flush,
  dense,
  children,
  sx,
  bodySx,
}: PanelProps) {
  const hasHeader = !!(title || eyebrow || actions || icon);
  const pad = dense ? 1.5 : 2;

  return (
    <Card sx={{ display: 'flex', flexDirection: 'column', ...sx }}>
      {hasHeader && (
        <>
          <Stack
            direction="row"
            sx={{
              alignItems: 'center',
              gap: 1.25,
              px: pad,
              py: dense ? 1 : 1.5,
              minHeight: dense ? 44 : 56,
            }}
          >
            {icon && (
              <Box
                aria-hidden
                sx={{
                  width: 30,
                  height: 30,
                  flexShrink: 0,
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: `${RADIUS.md}px`,
                  bgcolor: 'action.hover',
                  border: '1px solid',
                  borderColor: 'divider',
                  color: 'text.secondary',
                }}
              >
                <Iconify icon={icon} width={17} />
              </Box>
            )}

            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              {eyebrow && (
                <Typography
                  sx={{
                    fontSize: FONT_SIZE.xs,
                    fontWeight: 500,
                    color: 'text.disabled',
                    lineHeight: 1.3,
                  }}
                >
                  {eyebrow}
                </Typography>
              )}
              {title && (
                <Typography
                  noWrap
                  sx={{
                    fontFamily: FONT_STACK_DISPLAY,
                    fontSize: '0.9375rem',
                    fontWeight: 650,
                    letterSpacing: '-0.015em',
                    color: 'text.primary',
                  }}
                >
                  {title}
                </Typography>
              )}
              {subtitle && (
                <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary', lineHeight: 1.4 }}>
                  {subtitle}
                </Typography>
              )}
            </Box>

            {actions && (
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
                {actions}
              </Stack>
            )}
          </Stack>
          <Divider />
        </>
      )}

      <Box sx={{ flexGrow: 1, minWidth: 0, ...(flush ? {} : { p: pad }), ...bodySx }}>{children}</Box>

      {footer && (
        <>
          <Divider />
          <Box sx={{ px: pad, py: dense ? 1 : 1.25 }}>{footer}</Box>
        </>
      )}
    </Card>
  );
}
