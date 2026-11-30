import { FONT_SIZE, FONT_STACK_DISPLAY } from '@/components/ThemeRegistry/tokens';
import {
  Box,
  Card,
  Chip,
  Divider,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import moment from 'moment';

import type { TaxLossHarvesting } from '@/api/analytics';
import { Iconify } from '@/components/Iconify';
import { fnCurrency } from '@/utils/formatNumber';

type Props = {
  data: TaxLossHarvesting | null;
  isLoading: boolean;
};

const loss = (v: number) => {
  const amount = fnCurrency(Math.abs(v));
  return amount === '$0.00' ? amount : `-${amount}`;
};

function Metric({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <Box>
      <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.disabled' }}>{label}</Typography>
      <Typography sx={{ fontSize: '1.1rem', fontWeight: 700, color: color ?? 'text.primary' }}>{value}</Typography>
    </Box>
  );
}

export default function TaxLossHarvestingCard({ data, isLoading }: Props) {
  return (
    <Card variant="outlined">
      <Stack direction="row" sx={{ alignItems: 'center', px: 2, py: 1.25, gap: 1 }}>
        <Iconify icon="mdi:scissors-cutting" width={16} sx={{ color: 'primary.main' }} />
        <Typography
          sx={{
            fontFamily: FONT_STACK_DISPLAY,
            fontWeight: 650,
            fontSize: '0.9375rem',
            letterSpacing: '-0.015em',
            color: 'text.primary',
          }}
        >
          Tax-loss harvesting
        </Typography>
      </Stack>
      <Divider />

      {isLoading ? (
        <Box sx={{ p: 2 }}>
          <Skeleton variant="rounded" height={140} />
        </Box>
      ) : !data || data.candidates.length === 0 ? (
        <Stack sx={{ alignItems: 'center', justifyContent: 'center', py: 5, px: 2 }}>
          <Iconify icon="mdi:emoticon-happy-outline" width={28} sx={{ color: 'text.disabled', mb: 1 }} />
          <Typography sx={{ fontSize: '0.82rem', color: 'text.disabled', textAlign: 'center' }}>
            No tax lots are currently below cost. Lots trading under what you paid would appear here as candidates to
            realize a loss against your gains.
          </Typography>
        </Stack>
      ) : (
        <>
          <Stack
            direction="row"
            spacing={3}
            useFlexGap
            sx={{ flexWrap: 'wrap', px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}
          >
            <Metric label="Harvestable Now" value={loss(data.harvestableNow)} color="var(--pd-down)" />
            <Metric label="Total Unrealized Loss" value={loss(data.totalUnrealizedLoss)} color="var(--pd-down)" />
            <Metric label="Short-term" value={loss(data.shortTermLoss)} />
            <Metric label="Long-term" value={loss(data.longTermLoss)} />
          </Stack>

          <Box sx={{ maxHeight: 360, overflow: 'auto' }}>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.72rem' }}>Symbol</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.72rem' }}>
                    Losing Shares
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.72rem' }}>
                    Market Value
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.72rem' }}>
                    Unrealized Loss
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.72rem' }}>
                    Loss %
                  </TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.72rem' }}>
                    Term
                  </TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.72rem' }}>
                    Status
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.candidates.map((c) => (
                  <TableRow key={`${c.accountId}-${c.symbol}`} hover>
                    <TableCell sx={{ fontSize: '0.78rem', fontWeight: 600 }}>{c.symbol}</TableCell>
                    <TableCell align="right" sx={{ fontSize: '0.78rem', fontVariantNumeric: 'tabular-nums' }}>
                      {c.harvestQty.toLocaleString()}
                      {c.harvestQty < c.qty && (
                        <Typography component="span" sx={{ fontSize: '0.7rem', color: 'text.disabled' }}>
                          {' '}
                          of {c.qty.toLocaleString()}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right" sx={{ fontSize: '0.78rem', fontVariantNumeric: 'tabular-nums' }}>
                      {fnCurrency(c.marketValue)}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: 'var(--pd-down)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {loss(c.unrealizedLoss)}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{ fontSize: '0.78rem', color: 'var(--pd-down)', fontVariantNumeric: 'tabular-nums' }}
                    >
                      {c.lossPercent.toFixed(2)}%
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip
                        title={
                          c.term === 'mixed'
                            ? `Short-term ${loss(c.shortTermLoss)} · long-term ${loss(c.longTermLoss)}`
                            : ''
                        }
                      >
                        <Chip
                          label={c.term === 'long' ? 'Long' : c.term === 'mixed' ? 'Mixed' : 'Short'}
                          size="small"
                          sx={{
                            height: 18,
                            fontSize: '0.62rem',
                            fontWeight: 600,
                            bgcolor: c.term === 'long' ? 'var(--pd-up-bg)' : 'var(--pd-warn-bg)',
                            color: c.term === 'long' ? 'var(--pd-up)' : 'var(--pd-warn)',
                          }}
                        />
                      </Tooltip>
                    </TableCell>
                    <TableCell align="center">
                      {c.washSaleRisk ? (
                        <Tooltip
                          title={`Recent purchase — selling now may trigger the wash-sale rule. Clear after ${
                            c.washSaleClearDate
                              ? moment(c.washSaleClearDate).format('MMM D, YYYY')
                              : 'the 30-day window'
                          }.`}
                        >
                          <Chip
                            icon={<Iconify icon="mdi:alert" width={12} />}
                            label="Wash-sale risk"
                            size="small"
                            sx={{
                              height: 18,
                              fontSize: '0.62rem',
                              fontWeight: 600,
                              bgcolor: 'var(--pd-down-bg)',
                              color: 'var(--pd-down)',
                            }}
                          />
                        </Tooltip>
                      ) : (
                        <Chip
                          label="Clear"
                          size="small"
                          sx={{
                            height: 18,
                            fontSize: '0.62rem',
                            fontWeight: 600,
                            bgcolor: 'var(--pd-up-bg)',
                            color: 'var(--pd-up)',
                          }}
                        />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>

          <Typography sx={{ fontSize: '0.7rem', color: 'text.disabled', px: 2, py: 1 }}>
            Losses are measured per tax lot, so a position that is up overall can still have losing lots to harvest —
            sell just those with Specific lots in Mock trade or the Trade dialog's Highest cost method. Wash-sale flags
            look at purchases in every account. Tax-deferred and tax-free accounts are left out (set an account's tax
            treatment in Settings). Not tax advice — confirm with your broker's cost-basis records.
          </Typography>
        </>
      )}
    </Card>
  );
}
