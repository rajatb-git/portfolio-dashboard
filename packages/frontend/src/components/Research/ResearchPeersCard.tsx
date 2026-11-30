import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router-dom';

import { Iconify } from '@/components/Iconify';
import { FONT_SIZE, FONT_STACK_DISPLAY, MOTION, RADIUS } from '@/components/ThemeRegistry/tokens';
import Panel from '@/components/ui/Panel';

type Props = {
  peers: string[];
  currentSymbol: string;
  isLoading: boolean;
};

export default function ResearchPeersCard({ peers, currentSymbol, isLoading }: Props) {
  const others = peers.filter((p) => p !== currentSymbol);

  return (
    <Panel title="Peers" icon="tabler:arrows-shuffle" subtitle="Companies in the same industry">
      {isLoading ? (
        <Skeleton variant="rounded" height={96} />
      ) : others.length === 0 ? (
        <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
          No peers listed for this symbol.
        </Typography>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))', gap: 1 }}>
          {others.map((peer) => (
            <Box
              key={peer}
              component={Link}
              to={`/research?searchText=${encodeURIComponent(peer)}`}
              aria-label={`Research ${peer}`}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 0.5,
                px: 1.25,
                py: 1,
                borderRadius: `${RADIUS.md}px`,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'action.hover',
                color: 'text.primary',
                textDecoration: 'none',
                transition: `border-color ${MOTION.fast} ${MOTION.easing}, transform ${MOTION.normal} ${MOTION.spring}`,
                '& .peer-arrow': {
                  opacity: 0.35,
                  transition: `transform ${MOTION.normal} ${MOTION.spring}, opacity ${MOTION.fast}`,
                },
                '&:hover': {
                  borderColor: 'primary.main',
                  transform: 'translateY(-2px)',
                  '& .peer-arrow': { opacity: 1, transform: 'translate(2px, -2px)' },
                },
              }}
            >
              <Typography
                sx={{
                  fontFamily: FONT_STACK_DISPLAY,
                  fontWeight: 700,
                  fontSize: FONT_SIZE.md,
                  letterSpacing: '-0.02em',
                }}
              >
                {peer}
              </Typography>
              <Iconify className="peer-arrow" icon="tabler:arrow-up-right" width={15} aria-hidden />
            </Box>
          ))}
        </Box>
      )}
    </Panel>
  );
}
