import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import moment from 'moment';
import * as React from 'react';

import { Iconify } from '@/components/Iconify';
import { FONT_SIZE, FONT_STACK_DISPLAY, MOTION, RADIUS } from '@/components/ThemeRegistry/tokens';
import Panel from '@/components/ui/Panel';
import type { IMarketNews } from '@/models/MarketNews';

type Props = {
  news: Array<IMarketNews>;
  isNewsLoading: boolean;
};

const PAGE = 7;

const when = (unix: number) => {
  const m = moment.unix(unix);
  return moment().diff(m, 'hours') < 24 ? m.fromNow() : m.format('MMM D');
};

/** The newest story leads; the rest follow as a scannable list of headlines. */
export default function ResearchNewsCard({ news, isNewsLoading }: Props) {
  const [shown, setShown] = React.useState(PAGE);
  const [lead, ...rest] = news ?? [];

  return (
    <Panel
      title="News"
      icon="tabler:news"
      subtitle={news?.length ? `${news.length} stories this week` : undefined}
      flush
    >
      {isNewsLoading ? (
        <Box sx={{ p: 2, display: 'grid', gap: 1.5 }}>
          <Skeleton variant="rounded" height={120} />
          <Skeleton variant="rounded" height={56} />
          <Skeleton variant="rounded" height={56} />
        </Box>
      ) : !lead ? (
        <Typography sx={{ p: 2, fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>No news this week.</Typography>
      ) : (
        <>
          <Box
            component="a"
            href={lead.url}
            target="_blank"
            rel="noreferrer"
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: lead.image ? 'minmax(0, 1fr) 200px' : '1fr' },
              gap: 2,
              p: 2,
              color: 'inherit',
              textDecoration: 'none',
              borderBottom: '1px solid',
              borderColor: 'divider',
              transition: `background-color ${MOTION.fast} ${MOTION.easing}`,
              '&:hover': { bgcolor: 'action.hover', '& .lead-title': { textDecoration: 'underline' } },
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary', mb: 0.75 }}>
                {lead.source}, {when(lead.datetime)}
              </Typography>
              <Typography
                className="lead-title"
                sx={{
                  fontFamily: FONT_STACK_DISPLAY,
                  fontSize: { xs: '1.125rem', sm: '1.3125rem' },
                  fontWeight: 650,
                  letterSpacing: '-0.02em',
                  lineHeight: 1.25,
                  mb: 1,
                  textDecorationThickness: '1px',
                  textUnderlineOffset: '3px',
                }}
              >
                {lead.headline}
              </Typography>
              {lead.summary && (
                <Typography
                  sx={{
                    fontSize: FONT_SIZE.sm,
                    color: 'text.secondary',
                    lineHeight: 1.55,
                    maxWidth: '68ch',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {lead.summary}
                </Typography>
              )}
            </Box>
            {lead.image && (
              <Box
                component="img"
                src={lead.image}
                alt=""
                loading="lazy"
                onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                  e.currentTarget.style.display = 'none';
                }}
                sx={{
                  width: '100%',
                  height: { xs: 160, sm: 130 },
                  objectFit: 'cover',
                  borderRadius: `${RADIUS.lg}px`,
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              />
            )}
          </Box>

          <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {rest.slice(0, shown).map((x) => (
              <Box component="li" key={x.id}>
                <Box
                  component="a"
                  href={x.url}
                  target="_blank"
                  rel="noreferrer"
                  sx={{
                    display: 'flex',
                    gap: 1.5,
                    alignItems: 'baseline',
                    px: 2,
                    py: 1.25,
                    color: 'inherit',
                    textDecoration: 'none',
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    transition: `background-color ${MOTION.fast} ${MOTION.easing}`,
                    '& .news-arrow': {
                      opacity: 0,
                      transition: `opacity ${MOTION.fast}, transform ${MOTION.normal} ${MOTION.spring}`,
                    },
                    '&:hover': {
                      bgcolor: 'action.hover',
                      '& .news-arrow': { opacity: 1, transform: 'translate(2px, -2px)' },
                    },
                  }}
                >
                  <Typography
                    sx={{ flexShrink: 0, width: 72, fontSize: FONT_SIZE.xs, color: 'text.disabled' }}
                    title={moment.unix(x.datetime).format('MMM D, h:mm a')}
                  >
                    {when(x.datetime)}
                  </Typography>
                  <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                    <Typography sx={{ fontSize: FONT_SIZE.sm, fontWeight: 550, lineHeight: 1.4 }}>
                      {x.headline}
                    </Typography>
                    <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary', mt: 0.25 }}>
                      {x.source}
                    </Typography>
                  </Box>
                  <Iconify
                    className="news-arrow"
                    icon="tabler:arrow-up-right"
                    width={15}
                    aria-hidden
                    sx={{ flexShrink: 0 }}
                  />
                </Box>
              </Box>
            ))}
          </Box>

          {rest.length > shown && (
            <Box sx={{ p: 1, textAlign: 'center' }}>
              <Button size="small" onClick={() => setShown((n) => n + PAGE)}>
                Show {Math.min(PAGE, rest.length - shown)} more
              </Button>
            </Box>
          )}
        </>
      )}
    </Panel>
  );
}
