import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import moment from 'moment';
import { useNavigate } from 'react-router-dom';

import { Iconify } from '@/components/Iconify';
import { FONT_SIZE, FONT_STACK_DISPLAY, MOTION, RADIUS } from '@/components/ThemeRegistry/tokens';
import type { IIPO } from '@/models/IPOModel';
import { fnShortenCurrency } from '@/utils/formatNumber';

/** The next listings as a row of cards, soonest first, so what's coming this week is the first thing you see. */
export default function IPOSpotlight({ ipos }: { ipos: IIPO[] }) {
  const navigate = useNavigate();
  const today = moment().startOf('day');
  const upcoming = ipos
    .filter((i) => i.status !== 'withdrawn' && !moment(i.date).isBefore(today))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 8);

  if (upcoming.length === 0) return null;

  return (
    <Box>
      <Typography
        component="h2"
        sx={{
          fontFamily: FONT_STACK_DISPLAY,
          fontSize: '1.25rem',
          fontWeight: 700,
          letterSpacing: '-0.025em',
          mb: 1.25,
        }}
      >
        Coming up
      </Typography>
      <Box
        component="ul"
        sx={{
          listStyle: 'none',
          m: 0,
          p: 0,
          display: 'grid',
          gridAutoFlow: 'column',
          gridAutoColumns: { xs: '78%', sm: '260px' },
          gap: 1.5,
          overflowX: 'auto',
          pb: 1,
          scrollSnapType: 'x mandatory',
        }}
      >
        {upcoming.map((ipo) => {
          const days = moment(ipo.date).startOf('day').diff(today, 'days');
          return (
            <Box component="li" key={ipo.id} sx={{ scrollSnapAlign: 'start' }}>
              <Box
                component="button"
                type="button"
                onClick={() => navigate(`/ipo-calendar/${ipo.id}`, { state: { ipo } })}
                sx={{
                  width: '100%',
                  height: '100%',
                  textAlign: 'left',
                  font: 'inherit',
                  color: 'inherit',
                  cursor: 'pointer',
                  p: 2,
                  borderRadius: `${RADIUS.xl}px`,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: 'background.paper',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1.5,
                  transition: `transform ${MOTION.normal} ${MOTION.spring}, border-color ${MOTION.fast} ${MOTION.easing}`,
                  '&:hover': { transform: 'translateY(-3px)', borderColor: 'primary.main' },
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                  <Box>
                    <Typography
                      sx={{
                        fontFamily: FONT_STACK_DISPLAY,
                        fontSize: '1.75rem',
                        fontWeight: 750,
                        letterSpacing: '-0.04em',
                        lineHeight: 1,
                      }}
                    >
                      {moment(ipo.date).format('MMM D')}
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: FONT_SIZE.xs,
                        color: days <= 2 ? 'var(--pd-accent)' : 'text.secondary',
                        mt: 0.5,
                        fontWeight: 600,
                      }}
                    >
                      {days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}
                    </Typography>
                  </Box>
                  {ipo.watched && (
                    <Iconify
                      icon="tabler:bell-filled"
                      width={18}
                      sx={{ color: 'var(--pd-warn)' }}
                      aria-label="Watching"
                    />
                  )}
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography noWrap sx={{ fontSize: FONT_SIZE.md, fontWeight: 650 }}>
                    {ipo.name}
                  </Typography>
                  <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>
                    {ipo.symbol || 'Symbol pending'} on {ipo.exchange || 'an exchange to be named'}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 2.5, mt: 'auto' }}>
                  <Box>
                    <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>Price</Typography>
                    <Typography data-numeric="" sx={{ fontSize: FONT_SIZE.sm, fontWeight: 600 }}>
                      {ipo.price ? `$${ipo.price.replace('-', '–$')}` : '—'}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>Raising</Typography>
                    <Typography data-numeric="" sx={{ fontSize: FONT_SIZE.sm, fontWeight: 600 }}>
                      {ipo.totalSharesValue ? fnShortenCurrency(ipo.totalSharesValue) : '—'}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
