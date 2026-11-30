import { Box, Button, Card, Grid, Stack, Typography } from '@mui/material';
import * as React from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import apis from '@/api';
import type { SymbolPosition } from '@/api/holdings';
import { AgentInsight } from '@/api/live';
import { Iconify } from '@/components/Iconify';
import { PriceHistoryGraph } from '@/components/PriceHistoryGraph';
import AgentInsightsCard from '@/components/Research/AgentInsightsCard';
import AnalystConsensusCard from '@/components/Research/AnalystConsensusCard';
import ResearchDetailsCard from '@/components/Research/ResearchDetailsCard';
import ResearchEarningsHistoryCard from '@/components/Research/ResearchEarningsHistoryCard';
import ResearchInsiderCard from '@/components/Research/ResearchInsiderCard';
import ResearchMasthead from '@/components/Research/ResearchMasthead';
import ResearchMetricsCard, { type StockMetrics } from '@/components/Research/ResearchMetricsCard';
import ResearchNewsCard from '@/components/Research/ResearchNewsCard';
import ResearchNextEarningsCard from '@/components/Research/ResearchNextEarningsCard';
import ResearchNotesCard from '@/components/Research/ResearchNotesCard';
import ResearchPeersCard from '@/components/Research/ResearchPeersCard';
import ResearchPositionDetailsCard from '@/components/Research/ResearchPositionDetailsCard';
import ResearchSectionNav, {
  type ResearchSection,
  SECTION_SCROLL_MARGIN,
  scrollToSection,
} from '@/components/Research/ResearchSectionNav';
import ResearchTransactionsCard from '@/components/Research/ResearchTransactionsCard';
import MockTradeDialog, { type MockTradeInitial } from '@/components/Tax/MockTradeDialog';
import { FONT_SIZE, FONT_STACK_DISPLAY } from '@/components/ThemeRegistry/tokens';
import { useDashboardData } from '@/contexts/DashboardDataContext';
import StateView from '@/components/ui/StateView';
import { IAccount } from '@/models/AccountsModel';
import { CompanyProfile } from '@/models/CompanyProfileModel';
import { IMarketNews } from '@/models/MarketNews';
import { IPriceStore } from '@/models/PriceStoreModel';
import { IRecommendation } from '@/models/RecommendationModel';
import { ITransaction } from '@/models/TransactionsModel';
import LocalStorageArray from '@/utils/localStorageArray';

const SECTIONS: ResearchSection[] = [
  { id: 'r-overview', label: 'Overview' },
  { id: 'r-position', label: 'Your position' },
  { id: 'r-fundamentals', label: 'Fundamentals' },
  { id: 'r-earnings', label: 'Earnings' },
  { id: 'r-news', label: 'News' },
  { id: 'r-notes', label: 'Notes' },
];

// The top bar owns the search dialog; it opens on the same shortcut.
const openTickerSearch = () =>
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, metaKey: true }));

function Research() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Set by pages that link into research (e.g. Today's movers) so the user can
  // return to where they came from instead of hunting through the sidebar.
  const origin = location.state as { from?: string; fromLabel?: string } | null;
  const backTo = origin?.from;

  const [isPriceLoading, setIsPriceLoading] = React.useState(true);
  const [isRecommendationLoading, setIsRecommendationLoading] = React.useState(true);
  const [isNewsLoading, setIsNewsLoading] = React.useState(true);
  const [isCompanyProfileLoading, setIsCompanyProfileLoading] = React.useState(true);
  const [isMetricsLoading, setIsMetricsLoading] = React.useState(true);
  const [isPeersLoading, setIsPeersLoading] = React.useState(true);
  const [isEarningsLoading, setIsEarningsLoading] = React.useState(true);
  const [isEarningsHistoryLoading, setIsEarningsHistoryLoading] = React.useState(true);
  const [isInsiderLoading, setIsInsiderLoading] = React.useState(true);
  const [isAgentLoading, setIsAgentLoading] = React.useState(false);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [agentInsight, setAgentInsight] = React.useState<AgentInsight | null>(null);
  const [agentError, setAgentError] = React.useState<string | null>(null);
  const [agentEnabled, setAgentEnabled] = React.useState(false);

  const [companyProfile, setCompanyProfile] = React.useState<CompanyProfile | undefined>();
  const [companyProfileError, setCompanyProfileError] = React.useState<string | null>(null);
  const [price, setPrice] = React.useState<IPriceStore>();
  const [recommendation, setRecommendation] = React.useState<IRecommendation>();
  const [news, setNews] = React.useState<Array<IMarketNews>>([]);
  const [metrics, setMetrics] = React.useState<StockMetrics>();
  const [peers, setPeers] = React.useState<string[]>([]);
  const [earnings, setEarnings] = React.useState<any>(null);
  const [earningsHistory, setEarningsHistory] = React.useState<any[]>([]);
  const [insiderTransactions, setInsiderTransactions] = React.useState<any[]>([]);
  const [positions, setPositions] = React.useState<SymbolPosition[]>([]);
  const [mockTrade, setMockTrade] = React.useState<MockTradeInitial | null>(null);
  const [accounts, setAccounts] = React.useState<IAccount[]>([]);
  const [isPositionsLoading, setIsPositionsLoading] = React.useState(false);
  const [symbolTransactions, setSymbolTransactions] = React.useState<ITransaction[]>([]);
  const [isTransactionsLoading, setIsTransactionsLoading] = React.useState(false);
  const [searchText, setSearchText] = React.useState(searchParams.get('searchText')?.toUpperCase() || '');
  const { dashboardData } = useDashboardData();
  const held = React.useMemo(
    () =>
      [...new Set([...dashboardData].sort((a, b) => b.marketValue - a.marketValue).map((h) => h.symbol))].slice(0, 12),
    [dashboardData]
  );
  const recent = React.useMemo(
    () => (searchText ? [] : (LocalStorageArray.getAll('searchText') ?? []).slice(0, 12)),
    [searchText]
  );
  const pricePollNotified = React.useRef(false);

  // `force` is the refresh button: it tells the backend to bypass its caches and wait
  // for live data, instead of replaying the cached payload already on screen.
  const getResearchData = (searchTicker: string, force = false): Promise<unknown> => {
    if (!searchTicker) return Promise.resolve();

    LocalStorageArray.add('searchText', searchTicker.toUpperCase());

    setIsCompanyProfileLoading(true);
    setCompanyProfileError(null);
    const companyProfileFetch = apis.live
      .getCompanyProfile(searchTicker, force)
      .then((res) => setCompanyProfile(res))
      .catch((err) => {
        setCompanyProfile(undefined);
        setCompanyProfileError(err.message || 'Failed to load company profile');
        toast.error(err.message || 'Failed to load company profile');
      })
      .finally(() => setIsCompanyProfileLoading(false));

    setIsNewsLoading(true);
    const newsFetch = apis.live
      .getLiveNews(searchTicker, force)
      .then((res) => setNews(res))
      .catch((err) => toast.error(err.message, { toastId: err.message }))
      .finally(() => setIsNewsLoading(false));

    setIsPriceLoading(true);
    if (!force) setPrice(undefined);
    const priceFetch = apis.live
      .getLivePrice(searchTicker, force)
      .then((res) => setPrice(res))
      .catch((err) => {
        if (!force) setPrice(undefined);
        toast.error(err.message, { toastId: err.message });
      })
      .finally(() => setIsPriceLoading(false));

    setIsRecommendationLoading(true);
    const recommendationFetch = apis.live
      .getLiveRecommendation(searchTicker, force)
      .then((res) => setRecommendation(res))
      .catch((err) => toast.error(err.message, { toastId: err.message }))
      .finally(() => setIsRecommendationLoading(false));

    setIsMetricsLoading(true);
    const metricsFetch = apis.live
      .getStockMetrics(searchTicker, force)
      .then((res) => setMetrics(res))
      .catch((err) => toast.error(err.message, { toastId: err.message }))
      .finally(() => setIsMetricsLoading(false));

    setIsPeersLoading(true);
    const peersFetch = apis.live
      .getStockPeers(searchTicker, force)
      .then((res) => setPeers(res))
      .catch((err) => toast.error(err.message, { toastId: err.message }))
      .finally(() => setIsPeersLoading(false));

    setIsEarningsLoading(true);
    const earningsFetch = apis.live
      .getEarnings(searchTicker, force)
      .then((res) => setEarnings(res))
      .catch((err) => toast.error(err.message, { toastId: err.message }))
      .finally(() => setIsEarningsLoading(false));

    setIsEarningsHistoryLoading(true);
    const earningsHistoryFetch = apis.live
      .getEarningsHistory(searchTicker, force)
      .then((res) => setEarningsHistory(res ?? []))
      .catch((err) => {
        setEarningsHistory([]);
        toast.error(err.message || 'Failed to load earnings history');
      })
      .finally(() => setIsEarningsHistoryLoading(false));

    setIsInsiderLoading(true);
    const insiderFetch = apis.live
      .getInsiderTransactions(searchTicker, force)
      .then((res) => setInsiderTransactions(res ?? []))
      .catch((err) => {
        setInsiderTransactions([]);
        toast.error(err.message || 'Failed to load insider transactions');
      })
      .finally(() => setIsInsiderLoading(false));

    const positionsFetch = loadPositions(searchTicker);

    setIsTransactionsLoading(true);
    const transactionsFetch = apis.transactions
      .getBySymbol(searchTicker)
      .then((res) => setSymbolTransactions(res ?? []))
      .catch((err) => {
        setSymbolTransactions([]);
        toast.error(err.message || 'Failed to load transaction history');
      })
      .finally(() => setIsTransactionsLoading(false));

    if (agentEnabled) {
      fetchAgentInsights(searchTicker);
    }

    return Promise.all([
      companyProfileFetch,
      newsFetch,
      priceFetch,
      recommendationFetch,
      metricsFetch,
      peersFetch,
      earningsFetch,
      earningsHistoryFetch,
      insiderFetch,
      positionsFetch,
      transactionsFetch,
    ]);
  };

  const loadPositions = (ticker: string) => {
    setIsPositionsLoading(true);
    return apis.holdings
      .getBySymbol(ticker)
      .then((res) => setPositions(res ?? []))
      .catch((err) => {
        setPositions([]);
        toast.error(err.message || 'Failed to load position details');
      })
      .finally(() => setIsPositionsLoading(false));
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    getResearchData(searchText, true).finally(() => setIsRefreshing(false));
  };

  const fetchAgentInsights = (ticker: string) => {
    setIsAgentLoading(true);
    setAgentError(null);
    apis.live
      .getAgentInsights(ticker)
      .then((res) => setAgentInsight(res))
      .catch((err) => {
        setAgentInsight(null);
        setAgentError(err.message || 'Failed to load AI insights');
        toast.error(err.message || 'Failed to load AI insights');
      })
      .finally(() => setIsAgentLoading(false));
  };

  React.useEffect(() => {
    const searchTicker = searchParams.get('searchText')?.toUpperCase() || '';
    setSearchText(searchTicker);
    getResearchData(searchTicker);
  }, [searchParams]);

  // The quote keeps moving while the page sits open; without this the header shows
  // whatever it loaded with until the user navigates away. Each poll renders the
  // latest cached price and nudges the backend's revalidation forward.
  React.useEffect(() => {
    if (!searchText) return;

    const POLL_MS = 60_000;
    const tick = () => {
      if (document.visibilityState !== 'visible') return;
      apis.live
        .getLivePrice(searchText)
        .then((res) => {
          pricePollNotified.current = false;
          setPrice(res);
        })
        .catch((err) => {
          // Runs on a timer — surface the first failure rather than a toast a minute.
          if (pricePollNotified.current) return;
          pricePollNotified.current = true;
          toast.error(err.message || 'Failed to refresh price');
        });
    };

    const timer = window.setInterval(tick, POLL_MS);
    // Catch up immediately when the tab comes back after being hidden.
    document.addEventListener('visibilitychange', tick);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [searchText]);

  React.useEffect(() => {
    apis.live
      .getAiConfig()
      .then((config) => setAgentEnabled(config.enabled))
      .catch((err) => toast.error(err.message || 'Failed to load AI config'));
    apis.accounts
      .getAll()
      .then((res) => setAccounts(res ?? []))
      .catch((err) => toast.error(err.message || 'Failed to load accounts'));
  }, []);

  // ETFs and crypto have no company profile, so "not found" means nothing at all
  // came back: no profile, no price and no position.
  const notFound =
    !!searchText &&
    !isCompanyProfileLoading &&
    !isPriceLoading &&
    !isPositionsLoading &&
    !companyProfileError &&
    !companyProfile?.name &&
    !price?.price &&
    positions.length === 0;

  const back = backTo
    ? { label: `Back to ${origin?.fromLabel || 'previous page'}`, onClick: () => navigate(backTo) }
    : undefined;

  const backLink = back ? (
    <Box>
      <Button size="small" startIcon={<Iconify icon="tabler:arrow-left" width={16} />} onClick={back.onClick}>
        {back.label}
      </Button>
    </Box>
  ) : null;

  if (!searchText) {
    const pick = (sym: string) => navigate(`/research?searchText=${encodeURIComponent(sym)}`);
    const groups = [
      { label: 'Your holdings', symbols: held },
      { label: 'Recently researched', symbols: recent.filter((sym) => !held.includes(sym)) },
    ].filter((g) => g.symbols.length > 0);

    return (
      <Card sx={{ p: { xs: 3, sm: 5 }, position: 'relative', overflow: 'hidden' }}>
        <Box sx={{ maxWidth: 640, mx: 'auto', textAlign: 'center' }}>
          <Typography
            component="h1"
            sx={{
              fontFamily: FONT_STACK_DISPLAY,
              fontSize: { xs: '2rem', sm: '2.75rem' },
              fontWeight: 750,
              letterSpacing: '-0.045em',
              lineHeight: 1.05,
            }}
          >
            What are we looking at?
          </Typography>
          <Typography sx={{ mt: 1.5, fontSize: FONT_SIZE.md, color: 'text.secondary' }}>
            Price, fundamentals, news, insider trades and your own position, for any stock, fund or coin.
          </Typography>
          <Button
            onClick={openTickerSearch}
            startIcon={<Iconify icon="tabler:search" width={20} />}
            sx={{
              mt: 3,
              width: '100%',
              justifyContent: 'flex-start',
              px: 2.5,
              py: 1.75,
              borderRadius: '999px',
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'action.hover',
              color: 'text.secondary',
              fontSize: FONT_SIZE.md,
              fontWeight: 450,
              '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' },
            }}
          >
            Search a ticker or company
          </Button>
          {groups.map((g) => (
            <Box key={g.label} sx={{ mt: 3 }}>
              <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary', mb: 1.25 }}>{g.label}</Typography>
              <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, justifyContent: 'center' }}>
                {g.symbols.map((sym) => (
                  <Button
                    key={sym}
                    variant="outlined"
                    size="small"
                    onClick={() => pick(sym)}
                    sx={{ fontFamily: FONT_STACK_DISPLAY, fontWeight: 700 }}
                  >
                    {sym}
                  </Button>
                ))}
              </Stack>
            </Box>
          ))}
        </Box>
      </Card>
    );
  }

  if (notFound) {
    return (
      <Stack spacing={2}>
        {backLink}
        <Card>
          <StateView
            state="empty"
            icon="tabler:zoom-question"
            title={`Nothing found for ${searchText}`}
            message="Check the symbol. Crypto uses its coin symbol, such as BTC."
            minHeight={280}
            action={{ label: 'Search again', onClick: openTickerSearch }}
          />
        </Card>
      </Stack>
    );
  }

  if (searchText && !isCompanyProfileLoading && companyProfileError) {
    return (
      <Stack spacing={2}>
        {backLink}
        <Card>
          <StateView
            state="error"
            title={`Couldn't load ${searchText}`}
            message={companyProfileError}
            minHeight={280}
            action={{ label: 'Retry', onClick: () => getResearchData(searchText) }}
          />
        </Card>
      </Stack>
    );
  }

  const sectionSx = { scrollMarginTop: `${SECTION_SCROLL_MARGIN}px` };

  return (
    <Stack spacing={2.5}>
      <ResearchMasthead
        symbol={searchText}
        profile={companyProfile}
        isProfileLoading={isCompanyProfileLoading}
        price={price}
        isPriceLoading={isPriceLoading}
        week52={metrics ? { low: metrics.week52Low, high: metrics.week52High } : undefined}
        positions={positions}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        back={back}
        onJumpToPosition={() => scrollToSection('r-position')}
      />

      <ResearchSectionNav sections={SECTIONS} />

      <Box component="section" id="r-overview" aria-label="Overview" sx={sectionSx}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <PriceHistoryGraph symbol={searchText} />
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Stack spacing={2}>
              <AnalystConsensusCard recommendation={recommendation} isLoading={isRecommendationLoading} />
              <ResearchNextEarningsCard earnings={earnings} isLoading={isEarningsLoading} />
            </Stack>
          </Grid>
        </Grid>
      </Box>

      <Box component="section" id="r-position" aria-label="Your position" sx={sectionSx}>
        <Stack spacing={2}>
          <ResearchPositionDetailsCard
            symbol={searchText}
            positions={positions}
            accounts={accounts}
            isLoading={isPositionsLoading}
            onLotsSaved={() => loadPositions(searchText)}
            onMockTrade={setMockTrade}
          />
          <ResearchTransactionsCard
            transactions={symbolTransactions}
            accounts={accounts}
            isLoading={isTransactionsLoading}
          />
        </Stack>
      </Box>

      <Box component="section" id="r-fundamentals" aria-label="Fundamentals" sx={sectionSx}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 8 }} sx={{ display: 'flex', '& > *': { flexGrow: 1 } }}>
            <ResearchMetricsCard metrics={metrics} isLoading={isMetricsLoading} />
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }} sx={{ display: 'flex', '& > *': { flexGrow: 1 } }}>
            <ResearchDetailsCard companyProfile={companyProfile} isCompanyProfileLoading={isCompanyProfileLoading} />
          </Grid>
          <Grid size={12}>
            <ResearchPeersCard peers={peers} currentSymbol={searchText} isLoading={isPeersLoading} />
          </Grid>
        </Grid>
      </Box>

      <Box component="section" id="r-earnings" aria-label="Earnings and insiders" sx={sectionSx}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex', '& > *': { flexGrow: 1 } }}>
            <ResearchEarningsHistoryCard history={earningsHistory} isLoading={isEarningsHistoryLoading} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex', '& > *': { flexGrow: 1 } }}>
            <ResearchInsiderCard transactions={insiderTransactions} isLoading={isInsiderLoading} />
          </Grid>
        </Grid>
      </Box>

      <Box component="section" id="r-news" aria-label="News" sx={sectionSx}>
        <ResearchNewsCard news={news} isNewsLoading={isNewsLoading} />
      </Box>

      <Box component="section" id="r-notes" aria-label="Notes" sx={sectionSx}>
        <Stack spacing={2}>
          <ResearchNotesCard symbol={searchText} />
          {agentEnabled ? (
            <AgentInsightsCard
              insight={agentInsight}
              isLoading={isAgentLoading}
              error={agentError}
              onRefresh={() => fetchAgentInsights(searchText)}
            />
          ) : (
            <Card sx={{ px: 2, py: 1.5 }}>
              <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                <Iconify icon="tabler:sparkles" width={18} sx={{ color: 'var(--pd-ai)' }} />
                <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>
                  AI insights are off. Turn them on to get an analysis of {searchText} from public market data.
                </Typography>
                <Button size="small" onClick={() => navigate('/settings?tab=ai')}>
                  Open Settings
                </Button>
              </Stack>
            </Card>
          )}
        </Stack>
      </Box>

      <MockTradeDialog
        open={!!mockTrade}
        onClose={() => setMockTrade(null)}
        accounts={accounts}
        initial={mockTrade ?? undefined}
      />
    </Stack>
  );
}

export default function ResearchPage() {
  return (
    <React.Suspense>
      <Research />
    </React.Suspense>
  );
}
