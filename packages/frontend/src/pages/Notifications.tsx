import { Alert, Box, Button, MenuItem, Select, Stack, Typography } from '@mui/material';
import moment from 'moment';
import * as React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { toast } from 'react-toastify';

import apis from '@/api';
import type { NotificationRecord } from '@/api/notifications';
import { Iconify } from '@/components/Iconify';
import { FONT_SIZE, FONT_STACK_DISPLAY } from '@/components/ThemeRegistry/tokens';
import PageHeader from '@/components/ui/PageHeader';
import Panel from '@/components/ui/Panel';
import StateView, { type ViewState } from '@/components/ui/StateView';
import ToolbarButton from '@/components/ui/ToolbarButton';

// Every source the dispatcher can record, with the label and tint the row uses.
const KINDS: Record<string, { label: string; color: string; icon: string }> = {
  alert: { label: 'Price alert', color: '#3b82f6', icon: 'tabler:bell-ringing' },
  move: { label: 'Move', color: '#f59e0b', icon: 'tabler:trending-up' },
  spike: { label: 'Spike', color: '#ef4444', icon: 'tabler:bolt' },
  news: { label: 'News', color: '#8b5cf6', icon: 'tabler:news' },
  earnings: { label: 'Earnings', color: '#06b6d4', icon: 'tabler:calendar-event' },
  earnings_result: { label: 'Earnings result', color: '#06b6d4', icon: 'tabler:report-money' },
  dividend: { label: 'Dividend', color: '#22c55e', icon: 'tabler:coins' },
  ipo_reminder: { label: 'IPO reminder', color: '#ec4899', icon: 'tabler:rocket' },
  ipo_announcement: { label: 'New IPO', color: '#ec4899', icon: 'tabler:rocket' },
  summary: { label: 'Summary', color: '#64748b', icon: 'tabler:list-details' },
  digest: { label: 'Digest', color: '#64748b', icon: 'tabler:list-details' },
  test: { label: 'Test', color: '#64748b', icon: 'tabler:flask' },
};

const kindMeta = (kind: string) => KINDS[kind] ?? { label: kind, color: '#64748b', icon: 'tabler:bell' };

// Older records have no per-channel result and read as plain "Sent" / "Failed to send".
const channelList = (mqtt: boolean, push: boolean) => [mqtt && 'MQTT', push && 'phone'].filter(Boolean).join(' and ');

function DeliveryStatus({ item }: { item: NotificationRecord }) {
  const sentTo = channelList(item.mqtt === true, item.push === true);
  const failedOn = channelList(item.mqtt === false, item.push === false);
  const [icon, text, color] = item.noChannel
    ? ['tabler:bell-off', 'Not sent, no channel', 'text.secondary']
    : item.suppressed
      ? ['tabler:moon', 'Held for quiet hours', 'text.secondary']
      : item.delivered && failedOn
        ? ['tabler:alert-triangle', `Sent to ${sentTo}, failed on ${failedOn}`, 'warning.main']
        : item.delivered
          ? ['tabler:check', sentTo ? `Sent to ${sentTo}` : 'Sent', 'var(--pd-up)']
          : ['tabler:alert-triangle', failedOn ? `Failed to send to ${failedOn}` : 'Failed to send', 'var(--pd-down)'];
  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color }}>
      <Iconify icon={icon} width={14} />
      <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'inherit' }}>{text}</Typography>
    </Stack>
  );
}

export default function Notifications() {
  const [state, setState] = React.useState<ViewState>('loading');
  const [error, setError] = React.useState('');
  const [items, setItems] = React.useState<NotificationRecord[]>([]);
  const [total, setTotal] = React.useState(0);
  const [kind, setKind] = React.useState('');
  const [channelEnabled, setChannelEnabled] = React.useState(true);

  const load = React.useCallback(
    (quiet: boolean) => {
      if (!quiet) setState('loading');
      apis.notifications
        .getHistory(200, kind)
        .then((data) => {
          setItems(data.items ?? []);
          setTotal(data.total ?? 0);
          setChannelEnabled(data.channelEnabled);
          setState((data.items ?? []).length === 0 ? 'empty' : 'ready');
        })
        .catch((err) => {
          setItems([]);
          setError(err.message || 'Failed to load notification history');
          setState('error');
          toast.error(err.message || 'Failed to load notification history');
        });
    },
    [kind]
  );

  React.useEffect(() => {
    load(false);
  }, [load]);

  const handleClear = async () => {
    try {
      const result = await apis.notifications.clearHistory();
      toast.success(`Cleared ${result.deleted} notification${result.deleted === 1 ? '' : 's'}`);
      load(true);
    } catch (err: any) {
      toast.error(err.message || 'Failed to clear notification history');
    }
  };

  return (
    <Box>
      <PageHeader
        title="Notifications"
        subtitle="Everything that fired, sent or not, so you can tune thresholds against what actually happened"
        actions={
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Select
              size="small"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              displayEmpty
              sx={{ minWidth: 170, fontSize: '0.8rem' }}
            >
              <MenuItem value="">All sources</MenuItem>
              {Object.keys(KINDS).map((key) => (
                <MenuItem key={key} value={key}>
                  {KINDS[key].label}
                </MenuItem>
              ))}
            </Select>
            <ToolbarButton icon="tabler:refresh" label="Refresh" onClick={() => load(true)} />
            <ToolbarButton icon="tabler:trash" label="Clear all" onClick={handleClear} />
          </Stack>
        }
      />

      {!channelEnabled && (
        <Alert
          severity="warning"
          sx={{ mb: 2 }}
          action={
            <Button component={RouterLink} to="/settings?tab=alerts" color="inherit" size="small">
              Settings
            </Button>
          }
        >
          No notification channel is set up, so nothing is being sent to you. Alerts and reminders that fire are still
          listed here. Choose MQTT or Phone under Settings → Alert Notifications to get them on your phone.
        </Alert>
      )}

      <Panel
        title="History"
        subtitle={total > 0 ? `${total} record${total === 1 ? '' : 's'} kept for 30 days` : undefined}
        icon="tabler:bell-ringing"
        flush
      >
        {state !== 'ready' ? (
          <StateView
            state={state}
            message={error}
            title={state === 'empty' ? 'Nothing has fired yet' : undefined}
            icon="tabler:bell-off"
            minHeight={220}
          />
        ) : (
          <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {items.map((item, i) => {
              const meta = kindMeta(item.kind);
              const at = moment(item.createdAt);
              const newDay = i === 0 || !at.isSame(items[i - 1].createdAt, 'day');
              return (
                <React.Fragment key={item.id}>
                  {newDay && (
                    <Box
                      component="li"
                      aria-hidden
                      sx={{
                        px: 2,
                        pt: i === 0 ? 1.5 : 2.5,
                        pb: 0.75,
                        fontSize: FONT_SIZE.xs,
                        fontWeight: 600,
                        color: 'text.secondary',
                      }}
                    >
                      {at.calendar(null, {
                        sameDay: '[Today]',
                        lastDay: '[Yesterday]',
                        lastWeek: 'dddd',
                        sameElse: 'dddd, MMM D',
                      })}
                    </Box>
                  )}
                  <Box
                    component="li"
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: '36px minmax(0, 1fr) auto',
                      gap: 1.5,
                      alignItems: 'start',
                      px: 2,
                      py: 1.5,
                      borderTop: '1px solid',
                      borderColor: 'divider',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: '11px',
                        display: 'grid',
                        placeItems: 'center',
                        color: meta.color,
                        bgcolor: `${meta.color}1f`,
                        border: `1px solid ${meta.color}33`,
                      }}
                    >
                      <Iconify icon={meta.icon} width={18} />
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
                        {item.symbol && (
                          <Typography
                            component={RouterLink}
                            to={`/research?searchText=${encodeURIComponent(item.symbol)}`}
                            sx={{
                              fontFamily: FONT_STACK_DISPLAY,
                              fontWeight: 700,
                              fontSize: FONT_SIZE.sm,
                              color: 'text.primary',
                              textDecoration: 'none',
                              '&:hover': { textDecoration: 'underline' },
                            }}
                          >
                            {item.symbol}
                          </Typography>
                        )}
                        <Typography sx={{ fontSize: FONT_SIZE.sm, fontWeight: 600 }}>{item.title}</Typography>
                      </Stack>
                      <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary', mt: 0.25, maxWidth: '72ch' }}>
                        {item.message}
                      </Typography>
                      <Stack direction="row" spacing={1.5} sx={{ mt: 0.75, alignItems: 'center', flexWrap: 'wrap' }}>
                        <Typography sx={{ fontSize: FONT_SIZE.xs, fontWeight: 600, color: meta.color }}>
                          {meta.label}
                        </Typography>
                        <DeliveryStatus item={item} />
                      </Stack>
                    </Box>
                    <Typography
                      data-numeric=""
                      title={at.format('MMM D, YYYY HH:mm')}
                      sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary', whiteSpace: 'nowrap' }}
                    >
                      {at.format('HH:mm')}
                    </Typography>
                  </Box>
                </React.Fragment>
              );
            })}
          </Box>
        )}
      </Panel>
    </Box>
  );
}
