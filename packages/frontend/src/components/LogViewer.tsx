import { Box, Card, Typography } from '@mui/material';
import moment from 'moment';
import * as React from 'react';

import { FONT_SIZE, FONT_STACK_MONO, RADIUS } from '@/components/ThemeRegistry/tokens';

const LEVEL_TONE: Record<string, { color: string; bg: string }> = {
  error: { color: 'var(--pd-down)', bg: 'var(--pd-down-bg)' },
  warn: { color: 'var(--pd-warn)', bg: 'var(--pd-warn-bg)' },
  info: { color: 'text.secondary', bg: 'action.hover' },
};

export type LogLevelFilter = 'all' | 'error' | 'warn' | 'info';

type ViewerProps = { data: string; level: LogLevelFilter; query: string };

// Mirrors the backend winston format: `<timestamp> <LEVEL> [<label>] (<message>): <meta>`.
const LINE_RE = /^(\S+)\s+(\w+)\s+\[(.*?)\]\s+\((.*)\):\s?(.*)$/;

export const LogsViewer = ({ data, level, query }: ViewerProps) => {
  const needle = query.trim().toLowerCase();
  const all = React.useMemo(
    () =>
      data
        .trim()
        .split('\n')
        .filter(Boolean)
        .map((text, i) => ({ text, number: i + 1, parts: text.match(LINE_RE) })),
    [data]
  );
  const lines = all.filter(({ text, parts }) => {
    if (level !== 'all' && parts?.[2]?.toLowerCase() !== level) return false;
    return !needle || text.toLowerCase().includes(needle);
  });

  const counts = all.reduce<Record<string, number>>((acc, l) => {
    const lv = l.parts?.[2]?.toLowerCase() ?? 'other';
    acc[lv] = (acc[lv] ?? 0) + 1;
    return acc;
  }, {});

  let lastDay = '';

  return (
    <Card>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 2.5,
          px: 2,
          py: 1.5,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        {(['error', 'warn', 'info'] as const).map((lv) => (
          <Box key={lv} sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75 }}>
            <Typography
              data-numeric=""
              sx={{
                fontSize: '1.25rem',
                fontWeight: 600,
                color: counts[lv] && lv !== 'info' ? LEVEL_TONE[lv].color : 'text.primary',
              }}
            >
              {counts[lv] ?? 0}
            </Typography>
            <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
              {lv === 'error' ? 'errors' : lv === 'warn' ? 'warnings' : 'info'}
            </Typography>
          </Box>
        ))}
        <Box sx={{ flexGrow: 1 }} />
        {lines.length !== all.length && (
          <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary', alignSelf: 'center' }}>
            Showing {lines.length} of {all.length}
          </Typography>
        )}
      </Box>

      <Box sx={{ maxHeight: '75vh', overflow: 'auto' }}>
        {lines.length === 0 ? (
          <Typography sx={{ p: 3, textAlign: 'center', fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
            {data.trim() ? 'No lines match these filters.' : 'This log is empty.'}
          </Typography>
        ) : (
          lines.map(({ text, number, parts }) => {
            if (!parts) {
              return (
                <Box
                  key={number}
                  sx={{
                    px: 2,
                    py: 0.75,
                    fontFamily: FONT_STACK_MONO,
                    fontSize: FONT_SIZE.xs,
                    color: 'text.secondary',
                    whiteSpace: 'pre-wrap',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {text}
                </Box>
              );
            }
            const [, timestamp, lv, label, message, rest] = parts;
            const at = moment(timestamp);
            const dayKey = at.isValid() ? at.format('YYYY-MM-DD') : '';
            const showDay = dayKey && dayKey !== lastDay;
            lastDay = dayKey || lastDay;
            const tone = LEVEL_TONE[lv.toLowerCase()] ?? LEVEL_TONE.info;
            const meta = rest && rest !== '{}' && rest !== '""' ? rest : '';

            return (
              <React.Fragment key={number}>
                {showDay && (
                  <Typography
                    sx={{
                      position: 'sticky',
                      top: 0,
                      zIndex: 1,
                      px: 2,
                      py: 0.75,
                      fontSize: FONT_SIZE.xs,
                      fontWeight: 600,
                      color: 'text.secondary',
                      bgcolor: 'background.paper',
                      borderBottom: '1px solid',
                      borderColor: 'divider',
                    }}
                  >
                    {at.calendar(null, {
                      sameDay: '[Today]',
                      lastDay: '[Yesterday]',
                      lastWeek: 'dddd, MMM D',
                      sameElse: 'dddd, MMM D, YYYY',
                    })}
                  </Typography>
                )}
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '64px 58px 1fr', sm: '72px 64px 140px 1fr' },
                    columnGap: 1.5,
                    alignItems: 'baseline',
                    px: 2,
                    py: 0.875,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    bgcolor: lv.toLowerCase() === 'error' ? 'var(--pd-down-bg)' : 'transparent',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <Typography
                    data-numeric=""
                    sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}
                    title={timestamp}
                  >
                    {at.isValid() ? at.format('HH:mm:ss') : timestamp}
                  </Typography>
                  <Box
                    component="span"
                    sx={{
                      justifySelf: 'start',
                      px: 0.75,
                      borderRadius: `${RADIUS.sm}px`,
                      fontSize: FONT_SIZE.xs,
                      fontWeight: 600,
                      color: tone.color,
                      bgcolor: tone.bg,
                    }}
                  >
                    {lv.toLowerCase()}
                  </Box>
                  <Typography
                    noWrap
                    sx={{
                      display: { xs: 'none', sm: 'block' },
                      fontFamily: FONT_STACK_MONO,
                      fontSize: FONT_SIZE.xs,
                      color: 'text.secondary',
                    }}
                    title={label}
                  >
                    {label}
                  </Typography>
                  <Box sx={{ minWidth: 0, gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
                    <Typography sx={{ fontSize: FONT_SIZE.sm, overflowWrap: 'anywhere' }}>{message}</Typography>
                    {meta && (
                      <Typography
                        sx={{
                          mt: 0.25,
                          fontFamily: FONT_STACK_MONO,
                          fontSize: FONT_SIZE.xs,
                          color: 'text.secondary',
                          whiteSpace: 'pre-wrap',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {meta}
                      </Typography>
                    )}
                  </Box>
                </Box>
              </React.Fragment>
            );
          })
        )}
      </Box>
    </Card>
  );
};
