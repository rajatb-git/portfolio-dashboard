import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import { FONT_SIZE, RADIUS } from '@/components/ThemeRegistry/tokens';
import Panel from '@/components/ui/Panel';

export type StockMetrics = {
  week52High: number;
  week52Low: number;
  week52HighDate: string;
  week52LowDate: string;
  beta: number;
  peRatio: number;
  priceToBook: number;
  roeTTM: number;
  revenueGrowthTTMYoy: number;
  avgVolume10Day: number;
  shortInterest?: number;
  shortRatio?: number;
};

type Props = {
  metrics?: StockMetrics;
  isLoading: boolean;
};

type Tile = { label: string; value: string | null; hint: string; tone?: 'up' | 'down' };

const signedTone = (v?: number | null): Tile['tone'] => (v == null ? undefined : v >= 0 ? 'up' : 'down');

export default function ResearchMetricsCard({ metrics, isLoading }: Props) {
  const hasData = !!metrics && Object.values(metrics).some((v) => v != null);

  const tiles: Tile[] = metrics
    ? [
        {
          label: 'P/E (TTM)',
          value: metrics.peRatio?.toFixed(1) ?? null,
          hint: 'Price to earnings, trailing 12 months',
        },
        {
          label: 'Beta',
          value: metrics.beta?.toFixed(2) ?? null,
          hint: 'Volatility relative to the S&P 500. Above 1 moves more than the market.',
        },
        { label: 'Price / book', value: metrics.priceToBook?.toFixed(1) ?? null, hint: 'Price to book value, annual' },
        {
          label: 'Return on equity',
          value: metrics.roeTTM ? `${metrics.roeTTM.toFixed(1)}%` : null,
          hint: 'Trailing 12 months',
          tone: signedTone(metrics.roeTTM),
        },
        {
          label: 'Revenue growth',
          value: metrics.revenueGrowthTTMYoy
            ? `${metrics.revenueGrowthTTMYoy > 0 ? '+' : ''}${metrics.revenueGrowthTTMYoy.toFixed(1)}%`
            : null,
          hint: 'Trailing 12 months against the year before',
          tone: signedTone(metrics.revenueGrowthTTMYoy),
        },
        {
          label: 'Avg volume, 10 days',
          value: metrics.avgVolume10Day ? `${metrics.avgVolume10Day.toFixed(1)}M` : null,
          hint: 'Shares traded per day, in millions',
        },
        // Not in Finnhub's free metrics for most symbols; a tile that can only ever read "—" is noise.
        ...(metrics.shortInterest
          ? [
              {
                label: 'Short interest',
                value: `${metrics.shortInterest.toFixed(2)}M`,
                hint: 'Shares sold short, in millions',
              },
            ]
          : []),
        ...(metrics.shortRatio != null
          ? [
              {
                label: 'Days to cover',
                value: metrics.shortRatio.toFixed(1),
                hint: 'Short interest divided by average daily volume',
              },
            ]
          : []),
      ]
    : [];

  return (
    <Panel title="Key statistics" icon="tabler:chart-dots-3">
      {isLoading ? (
        <Skeleton variant="rounded" height={180} />
      ) : hasData ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 1.25 }}>
          {tiles.map((t) => (
            <Tooltip key={t.label} title={t.hint}>
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: `${RADIUS.lg}px`,
                  bgcolor: 'action.hover',
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary', mb: 0.5 }}>{t.label}</Typography>
                <Typography
                  data-numeric=""
                  sx={{
                    fontSize: '1.25rem',
                    fontWeight: 600,
                    letterSpacing: '-0.03em',
                    color: t.value == null ? 'text.disabled' : t.tone ? `var(--pd-${t.tone})` : 'text.primary',
                  }}
                >
                  {t.value ?? '—'}
                </Typography>
              </Box>
            </Tooltip>
          ))}
        </Box>
      ) : (
        <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
          No statistics for this symbol. Funds and crypto usually have none.
        </Typography>
      )}
    </Panel>
  );
}
