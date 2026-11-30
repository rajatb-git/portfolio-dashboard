import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import moment from 'moment';

import { FONT_SIZE } from '@/components/ThemeRegistry/tokens';
import Panel from '@/components/ui/Panel';
import type { CompanyProfile } from '@/models/CompanyProfileModel';
import { fnFormatCap, fnShortenNumber } from '@/utils/formatNumber';

type Props = {
  companyProfile?: CompanyProfile;
  isCompanyProfileLoading: boolean;
};

export default function ResearchDetailsCard({ companyProfile, isCompanyProfileLoading }: Props) {
  const p = companyProfile;
  const facts = p
    ? [
        { label: 'Market cap', value: p.marketCap ? fnFormatCap(p.marketCap) : null },
        {
          label: 'Shares outstanding',
          value: p.shareOutstanding ? fnShortenNumber(p.shareOutstanding * 10 ** 6) : null,
        },
        { label: 'Listed since', value: p.ipo ? moment(p.ipo).format('MMM D, YYYY') : null },
        { label: 'Country', value: p.country || null },
        { label: 'Currency', value: p.currency || null },
      ].filter((f) => f.value)
    : [];

  return (
    <Panel title="Company" icon="tabler:building">
      {isCompanyProfileLoading ? (
        <Skeleton variant="rounded" height={140} />
      ) : facts.length === 0 ? (
        <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
          No company profile for this symbol.
        </Typography>
      ) : (
        <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', rowGap: 1.25, columnGap: 2 }}>
          {facts.map((f) => (
            <Box key={f.label} sx={{ display: 'contents' }}>
              <Typography component="dt" sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
                {f.label}
              </Typography>
              <Typography
                component="dd"
                data-numeric=""
                sx={{ m: 0, fontSize: FONT_SIZE.sm, fontWeight: 600, textAlign: 'right' }}
              >
                {f.value}
              </Typography>
            </Box>
          ))}
        </Box>
      )}
    </Panel>
  );
}
