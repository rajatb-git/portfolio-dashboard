import {
  Box,
  Card,
  Chip,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import moment from 'moment';

import type { AgentInsight } from '@/api/live';
import { FONT_STACK_DISPLAY } from '@/components/ThemeRegistry/tokens';
import { Iconify } from '@/components/Iconify';

const SENTIMENT_CONFIG = {
  bullish: {
    color: 'var(--pd-up)',
    bg: 'var(--pd-up-bg)',
    border: 'var(--pd-up-border)',
    icon: 'eva:trending-up-fill',
    label: 'Bullish',
  },
  bearish: {
    color: 'var(--pd-down)',
    bg: 'var(--pd-down-bg)',
    border: 'var(--pd-down-border)',
    icon: 'eva:trending-down-fill',
    label: 'Bearish',
  },
  neutral: {
    color: 'var(--pd-warn)',
    bg: 'var(--pd-warn-bg)',
    border: 'rgba(245,158,11,0.25)',
    icon: 'pepicons-pop:line-x',
    label: 'Neutral',
  },
};

const RATING_CONFIG = {
  buy: {
    color: 'var(--pd-up)',
    bg: 'var(--pd-up-bg)',
    border: 'rgba(34,197,94,0.3)',
    icon: 'mdi:cart-arrow-down',
    label: 'Buy',
  },
  hold: {
    color: 'var(--pd-warn)',
    bg: 'var(--pd-warn-bg)',
    border: 'rgba(245,158,11,0.3)',
    icon: 'mdi:hand-back-right-outline',
    label: 'Hold',
  },
  sell: {
    color: 'var(--pd-down)',
    bg: 'var(--pd-down-bg)',
    border: 'rgba(239,68,68,0.3)',
    icon: 'mdi:cart-arrow-up',
    label: 'Sell',
  },
};

type SectionProps = {
  title: string;
  icon: string;
  iconColor: string;
  items: string[];
};

function InsightSection({ title, icon, iconColor, items }: SectionProps) {
  if (items.length === 0) return null;
  return (
    <Box>
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', px: 2, pt: 1.5, pb: 0.5 }}>
        <Iconify icon={icon} width={15} sx={{ color: iconColor }} />
        <Typography
          sx={{
            fontSize: '0.68rem',
            fontWeight: 700,
            color: 'text.secondary',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          {title}
        </Typography>
      </Stack>
      <List dense sx={{ py: 0, px: 1 }}>
        {items.map((item, i) => (
          <ListItem key={i} sx={{ py: 0.25, px: 1 }}>
            <ListItemIcon sx={{ minWidth: 20 }}>
              <Box
                sx={{
                  width: 4,
                  height: 4,
                  borderRadius: '50%',
                  bgcolor: iconColor,
                }}
              />
            </ListItemIcon>
            <ListItemText
              primary={item}
              slotProps={{
                primary: {
                  sx: {
                    fontSize: '0.78rem',
                    color: 'text.secondary',
                    lineHeight: 1.5,
                  },
                },
              }}
            />
          </ListItem>
        ))}
      </List>
    </Box>
  );
}

type Props = {
  insight: AgentInsight | null;
  isLoading: boolean;
  error?: string | null;
  onRefresh?: () => void;
};

export default function AgentInsightsCard({ insight, isLoading, error, onRefresh }: Props) {
  const sentimentStyle = insight ? SENTIMENT_CONFIG[insight.sentiment] : null;
  const ratingStyle = insight ? RATING_CONFIG[insight.rating] : null;

  return (
    <Card
      variant="outlined"
      sx={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', p: '10px 16px' }}>
          <Iconify icon="fluent:brain-sparkle-20-filled" width={16} sx={{ color: 'var(--pd-ai)' }} />
          <Typography
            sx={{
              fontFamily: FONT_STACK_DISPLAY,
              fontWeight: 650,
              fontSize: '0.9375rem',
              letterSpacing: '-0.015em',
              color: 'text.primary',
            }}
          >
            AI insights
          </Typography>
        </Stack>
        {onRefresh && (
          <Tooltip title="Regenerate insights">
            <IconButton size="small" onClick={onRefresh} sx={{ color: 'text.disabled' }}>
              <Iconify icon="mingcute:refresh-3-fill" width={16} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
      <Divider />

      {isLoading ? (
        <Stack spacing={1.5} sx={{ p: 2 }}>
          <Skeleton variant="rounded" height={16} width="30%" />
          <Skeleton variant="rounded" height={48} />
          <Skeleton variant="rounded" height={80} />
          <Skeleton variant="rounded" height={60} />
        </Stack>
      ) : error ? (
        <Stack sx={{ alignItems: 'center', justifyContent: 'center', p: 3, flexGrow: 1 }}>
          <Iconify icon="mdi:alert-circle-outline" width={32} sx={{ color: 'error.main', mb: 1 }} />
          <Typography
            sx={{
              color: 'error.main',
              fontSize: '0.82rem',
              textAlign: 'center',
              fontWeight: 500,
            }}
          >
            Failed to load AI insights
          </Typography>
          <Typography
            sx={{
              color: 'text.disabled',
              fontSize: '0.75rem',
              textAlign: 'center',
              mt: 0.5,
            }}
          >
            {error}
          </Typography>
        </Stack>
      ) : !insight ? (
        <Stack sx={{ alignItems: 'center', justifyContent: 'center', p: 3, flexGrow: 1 }}>
          <Iconify icon="fluent:brain-sparkle-20-regular" width={32} sx={{ color: 'text.disabled', mb: 1 }} />
          <Typography
            sx={{
              color: 'text.disabled',
              fontSize: '0.82rem',
              textAlign: 'center',
            }}
          >
            No insights available yet. Click refresh to generate.
          </Typography>
        </Stack>
      ) : (
        <Box sx={{ flexGrow: 1 }}>
          {/* Sentiment badge */}
          {sentimentStyle && (
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', px: 2, pt: 1.5 }}>
              <Stack direction="row" sx={{ alignItems: 'center' }} spacing={1}>
                <Chip
                  icon={<Iconify icon={sentimentStyle.icon} width={16} />}
                  label={sentimentStyle.label}
                  size="small"
                  sx={{
                    height: 24,
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    bgcolor: sentimentStyle.bg,
                    color: sentimentStyle.color,
                    border: `1px solid ${sentimentStyle.border}`,
                    '& .MuiChip-icon': { color: sentimentStyle.color },
                  }}
                />
                {insight.provider && (
                  <Chip
                    label={`${insight.provider} · ${insight.model}`}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: '0.62rem',
                      fontWeight: 500,
                      bgcolor: 'action.hover',
                      color: 'text.disabled',
                      border: '1px solid',
                      borderColor: 'divider',
                    }}
                  />
                )}
              </Stack>
              <Typography sx={{ fontSize: '0.65rem', color: 'text.disabled' }}>
                {moment(insight.generatedAt).fromNow()}
              </Typography>
            </Stack>
          )}

          {/* Summary */}
          <Typography
            sx={{
              px: 2,
              pt: 1.5,
              pb: 1,
              fontSize: '0.82rem',
              color: 'text.primary',
              lineHeight: 1.6,
            }}
          >
            {insight.summary}
          </Typography>

          {/* Rating call */}
          {ratingStyle && (
            <Box
              sx={{
                mx: 2,
                mb: 0.5,
                p: 1.5,
                borderRadius: 1.5,
                bgcolor: ratingStyle.bg,
                border: `1px solid ${ratingStyle.border}`,
              }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Iconify icon={ratingStyle.icon} width={20} sx={{ color: ratingStyle.color }} />
                <Typography
                  sx={{
                    fontSize: '0.95rem',
                    fontWeight: 800,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                    color: ratingStyle.color,
                  }}
                >
                  {ratingStyle.label}
                </Typography>
              </Stack>
              {insight.rationale && (
                <Typography sx={{ mt: 0.75, fontSize: '0.78rem', color: 'text.secondary', lineHeight: 1.5 }}>
                  {insight.rationale}
                </Typography>
              )}
            </Box>
          )}

          <InsightSection
            title="Key Points"
            icon="mdi:lightbulb-outline"
            iconColor="#3b82f6"
            items={insight.keyPoints}
          />
          <InsightSection
            title="Catalysts"
            icon="mdi:rocket-launch-outline"
            iconColor="var(--pd-up)"
            items={insight.catalysts}
          />
          <InsightSection title="Risks" icon="mdi:alert-outline" iconColor="var(--pd-down)" items={insight.risks} />

          <Typography
            sx={{
              px: 2,
              py: 1.5,
              fontSize: '0.62rem',
              color: 'text.disabled',
              fontStyle: 'italic',
            }}
          >
            AI-generated opinion for informational purposes only — not a guarantee. Do your own research.
          </Typography>
        </Box>
      )}
    </Card>
  );
}
