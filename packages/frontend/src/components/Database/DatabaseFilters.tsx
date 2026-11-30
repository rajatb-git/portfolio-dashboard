import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import moment from 'moment';
import * as React from 'react';
import { useSearchParams } from 'react-router-dom';

import { Iconify } from '@/components/Iconify';
import { FONT_SIZE, RADIUS } from '@/components/ThemeRegistry/tokens';
import type { IAccount } from '@/models/AccountsModel';

type Row = Record<string, unknown>;

const FILTER_KEYS = ['q', 'account', 'type', 'action', 'from', 'to'] as const;
type FilterKey = (typeof FILTER_KEYS)[number];
export type DatabaseFilterState = Record<FilterKey, string>;

// The field a collection's date range filters on. Imported trades carry the
// real trade date in `date`; `createdAt` is when they were imported.
const DATE_FIELD: Record<string, (row: Row) => unknown> = {
  transactions: (row) => row.date ?? row.createdAt,
  portfolio_snapshots: (row) => row.date ?? row.timestamp,
  alerts: (row) => row.createdAt,
  notes: (row) => row.createdAt,
};

const distinct = (rows: Row[], field: string) =>
  [...new Set(rows.map((r) => r[field]).filter((v): v is string => typeof v === 'string' && v !== ''))].sort();

function searchableText(row: Row, accountNames: Map<string, string>) {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(row)) {
    if (value == null || typeof value === 'object') continue;
    parts.push(String(value));
    if (key === 'accountId') parts.push(accountNames.get(String(value)) ?? '');
  }
  return parts.join(' ').toLowerCase();
}

/**
 * Filters for the Database page, kept in the URL so a filtered view survives a
 * refresh and can be linked to (e.g. `/database?collection=transactions&q=NVDA`).
 */
export function useDatabaseFilters(collection: string, rows: Row[], accounts: IAccount[]) {
  const [params, setParams] = useSearchParams();
  // The search box is typed into, so it is held locally and written to the URL
  // after a pause; reading each keystroke back from the URL drops characters.
  const urlQuery = params.get('q') ?? '';
  const [query, setQuery] = React.useState(urlQuery);
  const filters = {
    ...(Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) ?? ''])) as DatabaseFilterState),
    q: query,
  };

  const writeParam = React.useCallback(
    (key: FilterKey, value: string) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) next.set(key, value);
          else next.delete(key);
          return next;
        },
        { replace: true }
      ),
    [setParams]
  );

  // Switching tables clears the URL's filters; follow it.
  React.useEffect(() => {
    setQuery(urlQuery);
  }, [collection]);

  React.useEffect(() => {
    if (query === urlQuery) return;
    const id = window.setTimeout(() => writeParam('q', query), 300);
    return () => window.clearTimeout(id);
  }, [query, urlQuery, writeParam]);

  const setFilter = React.useCallback(
    (key: FilterKey, value: string) => (key === 'q' ? setQuery(value) : writeParam(key, value)),
    [writeParam]
  );

  const clear = React.useCallback(() => {
    setQuery('');
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const k of FILTER_KEYS) next.delete(k);
        return next;
      },
      { replace: true }
    );
  }, [setParams]);

  const accountNames = React.useMemo(() => new Map(accounts.map((a) => [a.id, a.name])), [accounts]);
  const dateOf = DATE_FIELD[collection];
  const terms = filters.q.toLowerCase().split(/\s+/).filter(Boolean);
  const from = filters.from ? moment(filters.from).startOf('day') : null;
  const to = filters.to ? moment(filters.to).endOf('day') : null;

  const predicate = (row: Row) => {
    if (filters.account && row.accountId !== filters.account) return false;
    if (filters.type && row.type !== filters.type) return false;
    if (filters.action && row.action !== filters.action) return false;
    if (dateOf && (from || to)) {
      const raw = dateOf(row);
      const at = raw ? moment(raw as string) : null;
      if (!at?.isValid()) return false;
      if (from && at.isBefore(from)) return false;
      if (to && at.isAfter(to)) return false;
    }
    if (terms.length) {
      const text = searchableText(row, accountNames);
      if (!terms.every((t) => text.includes(t))) return false;
    }
    return true;
  };

  const active = FILTER_KEYS.some((k) => filters[k]);

  return { filters, setFilter, clear, predicate, active, hasDates: !!dateOf };
}

type DatabaseFiltersProps = {
  collection: string;
  rows: Row[];
  accounts: IAccount[];
  shown: number;
  state: ReturnType<typeof useDatabaseFilters>;
};

export default function DatabaseFilters({ collection, rows, accounts, shown, state }: DatabaseFiltersProps) {
  const { filters, setFilter, clear, active, hasDates } = state;
  const searchRef = React.useRef<HTMLInputElement>(null);

  // "/" jumps to search, as in most tools with a big table, unless the user is already typing.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const accountIds = distinct(rows, 'accountId');
  const types = distinct(rows, 'type');
  const actions = distinct(rows, 'action');
  const accountName = (id: string) => accounts.find((a) => a.id === id)?.name ?? id;

  const select = (
    key: 'account' | 'type' | 'action',
    label: string,
    options: Array<{ value: string; label: string }>
  ) =>
    options.length > 1 || filters[key] ? (
      <TextField
        select
        size="small"
        label={label}
        value={filters[key]}
        onChange={(e) => setFilter(key, e.target.value)}
        sx={{ minWidth: 136 }}
      >
        <MenuItem value="">All</MenuItem>
        {options.map((o) => (
          <MenuItem key={o.value} value={o.value}>
            {o.label}
          </MenuItem>
        ))}
      </TextField>
    ) : null;

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.25,
        mb: 1.5,
        p: 1.5,
        borderRadius: `${RADIUS.lg}px`,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <TextField
        inputRef={searchRef}
        size="small"
        value={filters.q}
        onChange={(e) => setFilter('q', e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && filters.q) {
            e.stopPropagation();
            setFilter('q', '');
          }
        }}
        placeholder={collection === 'accounts' ? 'Search accounts' : 'Search symbol, name, account, note…'}
        slotProps={{
          htmlInput: { 'aria-label': `Search ${collection.replace('_', ' ')}`, spellCheck: false },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Iconify icon="tabler:search" width={17} aria-hidden />
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position="end">
                {filters.q ? (
                  <Box
                    component="button"
                    type="button"
                    onClick={() => setFilter('q', '')}
                    aria-label="Clear search"
                    sx={{
                      display: 'flex',
                      p: 0.25,
                      border: 0,
                      bgcolor: 'transparent',
                      color: 'text.secondary',
                      cursor: 'pointer',
                    }}
                  >
                    <Iconify icon="tabler:x" width={16} />
                  </Box>
                ) : (
                  <Box
                    component="kbd"
                    aria-hidden
                    sx={{
                      px: 0.75,
                      borderRadius: `${RADIUS.xs}px`,
                      border: '1px solid',
                      borderColor: 'divider',
                      fontSize: FONT_SIZE.xs,
                      fontFamily: 'inherit',
                      color: 'text.secondary',
                    }}
                  >
                    /
                  </Box>
                )}
              </InputAdornment>
            ),
          },
        }}
        sx={{ flex: '1 1 200px', maxWidth: 380 }}
      />

      {select(
        'account',
        'Account',
        accountIds.map((id) => ({ value: id, label: accountName(id) }))
      )}
      {select(
        'type',
        'Type',
        types.map((t) => ({ value: t, label: t }))
      )}
      {select(
        'action',
        'Action',
        actions.map((a) => ({ value: a, label: a }))
      )}

      {hasDates && (
        <>
          <TextField
            type="date"
            size="small"
            label="From"
            value={filters.from}
            onChange={(e) => setFilter('from', e.target.value)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: filters.to || undefined } }}
            sx={{ width: 150 }}
          />
          <TextField
            type="date"
            size="small"
            label="To"
            value={filters.to}
            onChange={(e) => setFilter('to', e.target.value)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: filters.from || undefined } }}
            sx={{ width: 150 }}
          />
        </>
      )}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto', flexShrink: 0 }}>
        <Typography role="status" sx={{ fontSize: FONT_SIZE.sm, color: 'text.secondary', whiteSpace: 'nowrap' }}>
          {active ? `${shown} of ${rows.length}` : `${rows.length}`} {rows.length === 1 ? 'record' : 'records'}
        </Typography>
        {active && (
          <Button size="small" onClick={clear} startIcon={<Iconify icon="tabler:filter-off" width={16} />}>
            Clear
          </Button>
        )}
      </Box>
    </Box>
  );
}
