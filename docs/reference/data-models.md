# Data models

Every record in MongoDB carries a common base, and each collection adds its own
fields on top.

```ts
interface ISkewerModel {
  id: string;         // application-level id (not Mongo's _id)
  createdAt: string;  // ISO 8601
  updatedAt: string;  // ISO 8601
}
```

Models are declared once in `packages/backend/src/models/` and wrapped by
`MongoModel` (`utils/mongoModel.ts`), which gives each collection a schema, a
synchronous read API after `initialize()`, and consistent id handling.

## Core entities

### Account

A brokerage account. Holdings and transactions hang off one.

```ts
interface IAccount {
  name: string;
  cashBalance?: number;
}
```

### Holding

A position you own.

```ts
interface IHoldings {
  id: string;
  accountId: string;
  name: string;
  symbol: string;
  qty: number;
  averagePrice: number;
  type: 'stock' | 'crypto';
  lots?: ITaxLot[];  // one per purchase; qty/averagePrice are their aggregate
}

interface ITaxLot {
  id: string;
  qty: number;
  price: number;        // cost per share
  date: string;         // acquisition date (ISO)
  estimated?: boolean;  // date/cost inferred, not recorded from a trade
}
```

Holdings created before lot tracking have no `lots`; they are rebuilt from the
transaction log (FIFO) on read and persisted on the next trade. When the log
does not reconcile with the stored quantity, the position is shown as one
`estimated` lot until you edit it on the Research page.

### Transaction

A buy, sell, dividend, deposit or withdrawal. A dividend stores the paying
ticker as `symbol` and its cash amount as `qty` (with `price: 1`, `type:
'cash'`), like a deposit.

```ts
interface ITransaction {
  accountId: string;
  symbol: string;
  qty: number;
  price: number;
  type: 'stock' | 'crypto' | 'cash';
  action: string;   // buy | sell | dividend | deposit | withdraw
  pnl?: number;
  date?: string;    // real trade date for imported history
  lotId?: string;   // buys: the tax lot opened
  lots?: Array<{ lotId: string; qty: number; price: number; date: string }>; // sells: lots relieved
}
```

`createdAt` is always the insert time, which is why imported rows carry their
original trade date in `date`.

### Alert

A price watch. See [Alerts](/features/alerts) for what each condition means.

```ts
type AlertCondition = 'price' | 'trailing_stop' | 'pct_from_high' | 'cost_basis';

interface IAlert {
  symbol: string;
  type: 'stock' | 'crypto';
  condition: AlertCondition;
  targetPrice: number;
  direction: 'above' | 'below';
  trailPercent?: number;      // trailing_stop
  thresholdPercent?: number;  // pct_from_high
  note?: string;
  peakPrice?: number;         // maintained by the monitor
  triggeredAt?: string | null;
  lastPrice?: number;
  lastCheckedAt?: string;
}
```

### Portfolio snapshot

One point on the performance chart.

```ts
interface IPortfolioSnapshot {
  timestamp: string;  // ISO 8601, unique per calculation — used as the record id
  date: string;       // YYYY-MM-DD calendar day
  totalValue: number;
}
```

## Derived shapes

### HoldingAggregate

What `GET /dashboard` returns: a holding joined with live market data.

```ts
type HoldingAggregate = {
  accountId: string;
  name: string;
  symbol: string;
  qty: number;
  averagePrice: number;
  type: 'stock' | 'crypto';
  currentPrice: number;
  priceDate: string;
  percentChange: number;
  dayHigh: number;
  dayLow: number;
  originalValue: number;
  totalGL: number;
  totalGLPercent: number;
  marketValue: number;
  buy: number;
  hold: number;
  sell: number;
  strongBuy: number;
  strongSell: number;
};
```

::: warning `HoldingAggregate` has no `id`
It is not assignable to `IHoldings`. Key it by `symbol`, and narrow with
`Pick<IHoldings, …>` where a component needs to accept both shapes.
:::

## Settings collection

Every in-app setting is one document in the `settings` collection, keyed by a
short name:

| Document `_id` | Holds |
|---|---|
| `ai` | Provider, model, keys |
| `notification` | MQTT broker connection (`mqtt: { … }`) |
| `alert_monitor` | Price alert monitor cadence |
| `move_alert` | Move and spike thresholds |
| `news_watch` | News alert options |
| `earnings_reminder` | Earnings alert options |
| `dividend_watch` | Dividend alert options |
| `ipo_reminder` / `ipo_announcement` | IPO alerts |
| `trading_summary` | Daily summary options |
| `quiet_hours` | Quiet-hours window and mode |
| `value_calc` | Snapshot tracker cadence |
| `scheduled_backup` | Backup interval and retention |
| `rebalance_target` | Target weights (`targets: [{ symbol, targetPercent }]`) |
| `portfolio_goal` | Goal value and date |
| `lock` | Passcode hash, salt, session secret, idle timeout |
| `tax` | Short-term, long-term and state tax rates |

A document only exists once that setting has been saved; until then the app
uses its defaults. Older versions kept each setting in its own `*_config`
collection. The backend moves those into `settings` on startup, and restoring
an old backup does the same, so nothing needs to be migrated by hand.

Supporting collections cover caches (`cache`, `price_store`,
`recommendations`), notification bookkeeping (`notification_history`,
`held_notification`, `seen_news`, `job_run_state`), IPO tracking (`ipo`,
`watched_ipo`, `announced_ipo`) and per-ticker `notes`.

All of them are included in a [backup zip](/guide/backups).
