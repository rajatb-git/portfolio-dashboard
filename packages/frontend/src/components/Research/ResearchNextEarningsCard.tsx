import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import moment from 'moment';

import { FONT_SIZE, FONT_STACK_DISPLAY } from '@/components/ThemeRegistry/tokens';
import Panel from '@/components/ui/Panel';

type Earnings = {
  date: string;
  epsEstimate: number | null;
  revenueEstimate: number | null;
  quarter: number;
  year: number;
  hour: string;
};

type Props = {
  earnings: Earnings | null;
  isLoading: boolean;
};

function formatRevenue(v: number | null) {
  if (!v) return '—';
  if (v >= 1e9) return `$${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  return `$${v}`;
}

const HOURS: Record<string, string> = { bmo: 'before the open', amc: 'after the close' };

export default function ResearchNextEarningsCard({ earnings, isLoading }: Props) {
  const days = earnings ? moment(earnings.date).startOf('day').diff(moment().startOf('day'), 'days') : null;

  return (
    <Panel title="Next earnings" icon="tabler:calendar-event">
      {isLoading ? (
        <Skeleton variant="rounded" height={110} />
      ) : !earnings ? (
        <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>No earnings date announced.</Typography>
      ) : (
        <>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
            <Typography
              data-numeric=""
              sx={{
                fontFamily: FONT_STACK_DISPLAY,
                fontSize: '2.75rem',
                fontWeight: 750,
                letterSpacing: '-0.05em',
                lineHeight: 1,
                // Within a week, an earnings date is something to plan around.
                color: days != null && days <= 7 ? 'var(--pd-accent)' : 'text.primary',
              }}
            >
              {days === 0 ? 'Today' : days}
            </Typography>
            {days !== 0 && (
              <Typography sx={{ fontSize: FONT_SIZE.md, color: 'text.secondary' }}>
                {days === 1 ? 'day away' : 'days away'}
              </Typography>
            )}
          </Box>
          <Typography sx={{ mt: 0.75, fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
            {moment(earnings.date).format('dddd, MMM D')}
            {HOURS[earnings.hour] ? `, ${HOURS[earnings.hour]}` : ''}. Q{earnings.quarter} of fiscal {earnings.year}.
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5, mt: 2 }}>
            {[
              {
                label: 'EPS estimate',
                value: earnings.epsEstimate != null ? `$${earnings.epsEstimate.toFixed(2)}` : '—',
              },
              { label: 'Revenue estimate', value: formatRevenue(earnings.revenueEstimate) },
            ].map((x) => (
              <Box key={x.label}>
                <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>{x.label}</Typography>
                <Typography data-numeric="" sx={{ fontSize: '1.0625rem', fontWeight: 600 }}>
                  {x.value}
                </Typography>
              </Box>
            ))}
          </Box>
        </>
      )}
    </Panel>
  );
}
