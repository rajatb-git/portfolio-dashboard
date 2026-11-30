import { Box, Skeleton, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import type { ApexOptions } from 'apexcharts';
import React from 'react';
import { toast } from 'react-toastify';

import apis from '@/api';
import type { Range } from '@/api/live';
import { Iconify } from '@/components/Iconify';
import Delta from '@/components/ui/Delta';
import Panel from '@/components/ui/Panel';

import { useThemeMode } from './ThemeRegistry/ThemeModeContext';
import { FONT_SIZE, FONT_STACK, FONT_STACK_MONO, SENTIMENT, sentimentOf } from './ThemeRegistry/tokens';

const ReactApexChart = React.lazy(() => import('react-apexcharts'));

type Props = {
  symbol: string;
};

type Candle = { x: string | number; y: [number, number, number, number] };
type ChartType = 'area' | 'candlestick';

const RANGE_OPTIONS: Range[] = ['1d', '5d', '1M', '3M', '6M', '1y', '2y', '3y'];
const RANGE_LABELS: Record<string, string> = {
  '1d': 'today',
  '5d': 'over 5 days',
  '1M': 'over a month',
  '3M': 'over 3 months',
  '6M': 'over 6 months',
  '1y': 'over a year',
  '2y': 'over 2 years',
  '3y': 'over 3 years',
};
const CHART_TYPE_KEY = 'research_chart_type';
const HEIGHT = 380;

const readChartType = (): ChartType => {
  try {
    return localStorage.getItem(CHART_TYPE_KEY) === 'candlestick' ? 'candlestick' : 'area';
  } catch {
    return 'area';
  }
};

export const PriceHistoryGraph = ({ symbol }: Props) => {
  const { resolvedMode: mode } = useThemeMode();
  const theme = useTheme();
  const [candles, setCandles] = React.useState<Candle[] | null>(null);
  const [range, setRange] = React.useState<Range>('6M');
  const [chartType, setChartType] = React.useState<ChartType>(readChartType);
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    if (!symbol) return;
    let cancelled = false;
    setIsLoading(true);
    apis.live
      .getPriceHistory(symbol, range)
      .then((data) => {
        if (!cancelled) setCandles((data as unknown as Candle[]) ?? []);
      })
      .catch((err) => {
        if (cancelled) return;
        setCandles(null);
        toast.error(err.message || 'Failed to load price history');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol, range]);

  const changeChartType = (_e: React.MouseEvent<HTMLElement>, next: ChartType | null) => {
    if (!next) return;
    setChartType(next);
    try {
      localStorage.setItem(CHART_TYPE_KEY, next);
    } catch {
      // Remembering the chart style is a convenience; private mode can refuse it.
    }
  };

  const first = candles?.[0]?.y[3];
  const last = candles?.[candles.length - 1]?.y[3];
  const rangeChange = first && last ? (last - first) / first : null;
  const tone = SENTIMENT[mode][sentimentOf(rangeChange)];

  const series =
    chartType === 'area'
      ? [{ name: symbol, data: (candles ?? []).map((c) => [new Date(c.x).getTime(), c.y[3]]) }]
      : [{ name: symbol, data: candles ?? [] }];

  const options: ApexOptions = {
    theme: { mode },
    colors: [tone.main],
    chart: {
      type: chartType,
      background: 'transparent',
      fontFamily: FONT_STACK,
      foreColor: theme.palette.text.secondary,
      toolbar: { show: false },
      zoom: { enabled: false },
      animations: { enabled: true, speed: 650, dynamicAnimation: { enabled: true, speed: 450 } },
    },
    stroke: chartType === 'area' ? { width: 2.25, curve: 'monotoneCubic' } : { width: 1 },
    fill:
      chartType === 'area'
        ? {
            type: 'gradient',
            gradient: { shadeIntensity: 0, opacityFrom: 0.35, opacityTo: 0, stops: [0, 95] },
          }
        : undefined,
    plotOptions: {
      candlestick: {
        colors: { upward: SENTIMENT[mode].up.main, downward: SENTIMENT[mode].down.main },
        wick: { useFillColor: true },
      },
    },
    xaxis: {
      type: 'datetime',
      labels: { datetimeUTC: false, style: { fontSize: '11px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
      crosshairs: { stroke: { color: theme.palette.text.disabled, dashArray: 4 } },
      tooltip: { enabled: false },
    },
    yaxis: {
      opposite: true,
      labels: {
        style: { fontSize: '11px', fontFamily: FONT_STACK_MONO },
        formatter: (v) => `$${v.toFixed(v >= 1000 ? 0 : 2)}`,
      },
    },
    tooltip: {
      theme: mode,
      x: { format: range === '1d' ? 'h:mm TT' : range === '5d' ? 'MMM dd, h:mm TT' : 'MMM dd, yyyy' },
      style: { fontSize: '13px', fontFamily: FONT_STACK },
    },
    grid: { borderColor: theme.palette.divider, strokeDashArray: 4, xaxis: { lines: { show: false } } },
    markers: { size: 0, hover: { size: 5 } },
    dataLabels: { enabled: false },
  };

  return (
    <Panel
      title="Price history"
      icon="tabler:chart-line"
      subtitle={
        rangeChange != null ? (
          <Box component="span" sx={{ display: 'inline-flex', gap: 0.5, alignItems: 'baseline' }}>
            <Delta value={rangeChange} size="small" /> {RANGE_LABELS[range]}
          </Box>
        ) : undefined
      }
      actions={
        <ToggleButtonGroup size="small" value={chartType} exclusive onChange={changeChartType} aria-label="Chart style">
          <ToggleButton value="area" aria-label="Line">
            <Iconify icon="tabler:chart-area-line" width={17} />
          </ToggleButton>
          <ToggleButton value="candlestick" aria-label="Candles">
            <Iconify icon="tabler:chart-candle" width={17} />
          </ToggleButton>
        </ToggleButtonGroup>
      }
    >
      <ToggleButtonGroup
        size="small"
        value={range}
        exclusive
        onChange={(_e, next: Range | null) => next && setRange(next)}
        aria-label="Range"
        sx={{ mb: 1, maxWidth: '100%', overflowX: 'auto' }}
      >
        {RANGE_OPTIONS.map((option) => (
          <ToggleButton key={option} value={option} sx={{ px: { xs: 1, sm: 1.5 } }}>
            {option}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      {!candles && isLoading && <Skeleton variant="rounded" height={HEIGHT} />}
      {candles && candles.length === 0 && !isLoading && (
        <Typography sx={{ py: 8, textAlign: 'center', fontSize: FONT_SIZE.sm, color: 'text.secondary' }}>
          No trading history for this range.
        </Typography>
      )}
      {candles && candles.length > 0 && (
        <Box sx={{ opacity: isLoading ? 0.45 : 1, transition: 'opacity 150ms', mx: -1 }} aria-busy={isLoading}>
          <React.Suspense fallback={<Skeleton variant="rounded" height={HEIGHT} />}>
            <ReactApexChart
              key={chartType}
              options={options}
              series={series as ApexOptions['series']}
              type={chartType}
              height={HEIGHT}
              width="100%"
            />
          </React.Suspense>
        </Box>
      )}
    </Panel>
  );
};
