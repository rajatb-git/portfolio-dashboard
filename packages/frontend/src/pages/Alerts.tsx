import { FONT_SIZE, FONT_STACK_DISPLAY, MOTION } from '@/components/ThemeRegistry/tokens';
import {
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import moment from 'moment';
import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

import apis from '@/api';
import AlertDialog, { type DraftAlert, EMPTY_DRAFT } from '@/components/Alerts/AlertDialog';
import { Iconify } from '@/components/Iconify';
import Delta from '@/components/ui/Delta';
import PageHeader from '@/components/ui/PageHeader';
import ToolbarButton from '@/components/ui/ToolbarButton';
import { ALERT_CONDITION_LABELS, type IAlertStatus } from '@/models/AlertModel';
import { fnCurrency } from '@/utils/formatNumber';
import { notifyTriggeredAlerts } from '@/utils/priceAlertNotifications';

export default function Alerts() {
  const navigate = useNavigate();
  const [statuses, setStatuses] = React.useState<IAlertStatus[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<DraftAlert>(EMPTY_DRAFT);
  const [deleteTarget, setDeleteTarget] = React.useState<IAlertStatus | null>(null);

  const load = React.useCallback((silent: boolean) => {
    if (!silent) setIsLoading(true);
    apis.alerts
      .getStatus()
      .then((data) => {
        setStatuses(data ?? []);
        notifyTriggeredAlerts(data ?? []);
      })
      .catch((err) => {
        if (!silent) toast.error(err.message || 'Failed to load alerts');
      })
      .finally(() => {
        if (!silent) setIsLoading(false);
      });
  }, []);

  React.useEffect(() => {
    load(false);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') load(true);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const openCreate = () => {
    setEditing(EMPTY_DRAFT);
    setDialogOpen(true);
  };

  const openEdit = (a: IAlertStatus) => {
    setEditing({
      id: a.id,
      symbol: a.symbol,
      type: a.type,
      condition: a.condition ?? 'price',
      direction: a.direction,
      targetPrice: String(a.targetPrice),
      trailPercent: String(a.trailPercent ?? 10),
      thresholdPercent: String(a.thresholdPercent ?? 20),
      note: a.note ?? '',
    });
    setDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apis.alerts.remove(deleteTarget.id);
      toast.success(`Alert for ${deleteTarget.symbol} deleted`);
      load(true);
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete alert');
    } finally {
      setDeleteTarget(null);
    }
  };

  const triggeredCount = statuses.filter((s) => s.triggered).length;

  return (
    <Box>
      <PageHeader
        title="Alerts"
        subtitle={
          triggeredCount > 0
            ? `${triggeredCount} alert${triggeredCount === 1 ? '' : 's'} triggered`
            : 'Price triggers on the symbols you follow'
        }
        actions={
          <>
            <ToolbarButton icon="tabler:refresh" label="Refresh alerts" onClick={() => load(false)} busy={isLoading} />
            <Button
              variant="contained"
              size="small"
              startIcon={<Iconify icon="tabler:plus" width={16} aria-hidden />}
              onClick={openCreate}
            >
              New alert
            </Button>
          </>
        }
      />

      <Card variant="outlined">
        <Stack direction="row" sx={{ alignItems: 'center', px: 2, py: 1.25, gap: 1 }}>
          <Iconify
            icon="tabler:bell-ringing"
            width={16}
            sx={{ color: triggeredCount > 0 ? 'var(--pd-warn)' : 'primary.main' }}
          />
          <Typography
            sx={{
              fontFamily: FONT_STACK_DISPLAY,
              fontWeight: 650,
              fontSize: '0.9375rem',
              letterSpacing: '-0.015em',
              color: 'text.primary',
            }}
          >
            Price alerts
          </Typography>
          {triggeredCount > 0 && (
            <Chip
              label={`${triggeredCount} triggered`}
              size="small"
              sx={{
                height: 18,
                fontSize: '0.65rem',
                fontWeight: 700,
                bgcolor: 'var(--pd-warn-bg)',
                color: 'var(--pd-warn)',
                border: '1px solid rgba(245,158,11,0.3)',
              }}
            />
          )}
        </Stack>
        <Divider />

        {isLoading ? (
          <Box sx={{ p: 2 }}>
            <Skeleton variant="rounded" height={120} />
          </Box>
        ) : statuses.length === 0 ? (
          <Stack sx={{ alignItems: 'center', justifyContent: 'center', py: 5, px: 2 }}>
            <Iconify icon="tabler:bell-plus" width={28} sx={{ color: 'text.disabled', mb: 1 }} />
            <Typography sx={{ fontSize: '0.85rem', color: 'text.disabled', textAlign: 'center', mb: 1.5 }}>
              No alerts yet. Create one to get notified when any stock or crypto reaches your target price.
            </Typography>
            <Button variant="outlined" size="small" onClick={openCreate} sx={{ textTransform: 'none' }}>
              Create your first alert
            </Button>
          </Stack>
        ) : (
          <Box sx={{ p: 2, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 1.5 }}>
            {statuses.map((a) => {
              // How close the price is to firing, on a 0–20% scale: an alert 20% or
              // more away reads as empty, one about to fire reads as nearly full.
              const closeness = a.triggered
                ? 1
                : a.distancePercent == null
                  ? 0
                  : Math.max(0.03, 1 - Math.min(Math.abs(a.distancePercent), 20) / 20);
              const near = !a.triggered && a.distancePercent != null && Math.abs(a.distancePercent) < 3;
              const tone = a.triggered ? 'var(--pd-up)' : near ? 'var(--pd-warn)' : 'var(--pd-accent)';
              return (
                <Box
                  key={a.id}
                  sx={{
                    position: 'relative',
                    p: 2,
                    borderRadius: '16px',
                    border: '1px solid',
                    borderColor: a.triggered ? 'var(--pd-up-border)' : 'divider',
                    bgcolor: a.triggered ? 'var(--pd-up-bg)' : 'action.hover',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.5,
                  }}
                >
                  <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        component="button"
                        type="button"
                        onClick={() => navigate(`/research?searchText=${encodeURIComponent(a.symbol)}`)}
                        sx={{
                          p: 0,
                          border: 0,
                          bgcolor: 'transparent',
                          color: 'text.primary',
                          cursor: 'pointer',
                          fontFamily: FONT_STACK_DISPLAY,
                          fontSize: '1.375rem',
                          fontWeight: 750,
                          letterSpacing: '-0.03em',
                          lineHeight: 1.1,
                          '&:hover': { textDecoration: 'underline' },
                        }}
                      >
                        {a.symbol}
                      </Typography>
                      <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>
                        {a.conditionLabel || ALERT_CONDITION_LABELS[a.condition]}
                        {a.type === 'crypto' ? ', crypto' : ''}
                      </Typography>
                    </Box>
                    <Stack direction="row" sx={{ mr: -1, mt: -0.5 }}>
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => openEdit(a)} sx={{ color: 'text.secondary' }}>
                          <Iconify icon="tabler:pencil" width={17} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          onClick={() => setDeleteTarget(a)}
                          sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}
                        >
                          <Iconify icon="tabler:trash" width={17} />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Stack>

                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: 1 }}>
                    <Box>
                      <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>Now</Typography>
                      <Typography data-numeric="" sx={{ fontSize: '1.125rem', fontWeight: 600 }}>
                        {a.currentPrice != null ? fnCurrency(a.currentPrice) : '—'}
                      </Typography>
                      {a.percentChange != null && <Delta value={a.percentChange / 100} size="micro" />}
                    </Box>
                    <Iconify
                      icon={
                        a.direction === 'above' && a.condition === 'price'
                          ? 'tabler:arrow-up-right'
                          : 'tabler:arrow-down-right'
                      }
                      width={18}
                      sx={{ color: 'text.disabled', mb: 1 }}
                      aria-hidden
                    />
                    <Box sx={{ textAlign: 'right' }}>
                      <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }}>Fires at</Typography>
                      <Typography data-numeric="" sx={{ fontSize: '1.125rem', fontWeight: 600 }}>
                        {a.resolvedTarget != null ? fnCurrency(a.resolvedTarget) : '—'}
                      </Typography>
                      {a.reference && (
                        <Typography sx={{ fontSize: FONT_SIZE.xs, color: 'text.secondary' }} noWrap>
                          {a.reference.label} {fnCurrency(a.reference.value)}
                        </Typography>
                      )}
                    </Box>
                  </Stack>

                  <Box>
                    <Box sx={{ height: 6, borderRadius: 3, bgcolor: 'action.hover', overflow: 'hidden' }}>
                      <Box
                        sx={{
                          height: '100%',
                          width: `${closeness * 100}%`,
                          borderRadius: 3,
                          bgcolor: tone,
                          transition: `width 900ms ${MOTION.easeOut}`,
                        }}
                      />
                    </Box>
                    <Typography
                      sx={{
                        fontSize: FONT_SIZE.xs,
                        mt: 0.75,
                        color: a.triggered ? 'var(--pd-up)' : 'text.secondary',
                        fontWeight: a.triggered ? 600 : 450,
                      }}
                    >
                      {a.triggered
                        ? a.triggeredAt
                          ? `Triggered ${moment(a.triggeredAt).fromNow()}`
                          : 'Target reached. The monitor records it on its next check.'
                        : a.distancePercent != null
                          ? `${Math.abs(a.distancePercent).toFixed(2)}% ${a.distancePercent >= 0 ? 'rise' : 'drop'} to go`
                          : 'Waiting for a price'}
                    </Typography>
                  </Box>

                  {a.note && (
                    <Typography sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary', fontStyle: 'italic' }}>
                      {a.note}
                    </Typography>
                  )}
                </Box>
              );
            })}
          </Box>
        )}
      </Card>

      <Typography sx={{ fontSize: '0.72rem', color: 'text.disabled', mt: 1.5 }}>
        A background service checks these alerts on the server — stock alerts during US market hours (excluding
        holidays), crypto 24/7 — so triggers are recorded even when this page is closed. Enable desktop notifications
        under Settings → Dashboard to also be alerted in your browser, and tune the check frequency under Settings →
        Price Alert Monitor.
      </Typography>

      <AlertDialog
        open={dialogOpen}
        initial={editing}
        onClose={() => setDialogOpen(false)}
        onSaved={() => load(true)}
      />

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)}>
        <DialogTitle>Delete alert</DialogTitle>
        <DialogContent>
          <Typography>
            Delete the <strong>{deleteTarget?.symbol}</strong> alert{' '}
            {deleteTarget?.conditionLabel ? `(${deleteTarget.conditionLabel})` : ''}
            {deleteTarget?.note ? ` — “${deleteTarget.note}”` : ''}?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)} sx={{ textTransform: 'none' }}>
            Cancel
          </Button>
          <Button color="error" variant="contained" onClick={handleDelete} sx={{ textTransform: 'none' }}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
