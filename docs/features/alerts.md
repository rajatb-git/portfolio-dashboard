# Alerts & notifications

The app can watch your portfolio while you are not looking at it. Everything
here runs as a background service in the backend, and everything goes out
through the channel you choose under **Settings → Alert Notifications**: MQTT
(so alerts land wherever your broker routes them: Home Assistant, ntfy, a
script), straight to the installed app on your phone, or both.

## Price alerts

Create alerts per symbol on the **Alerts** page. Four condition types:

| Condition | Triggers when |
|---|---|
| **Price** | The price crosses a fixed target, above or below |
| **Trailing stop** | The price falls `trailPercent` from the highest price seen since the alert was created (the peak starts at the price on creation) |
| **% from high** | The price falls `thresholdPercent` below the 52-week high |
| **Cost basis** | The price crosses what the position actually cost you (only for symbols you hold) |

Each alert is a card showing the current price, the price it fires at, what
that is measured from (the peak, the 52-week high or your cost basis), and a
meter of how close the price is to firing, with how far it still has to move.

Each alert records when it triggered, the last price seen and when it was last
checked; the trigger clears itself when the condition stops holding, so an alert
is armed again rather than needing to be recreated.

The **Price Alert Monitor** evaluates them in the background — enabled by
default, every 5 minutes.

Browser notifications can be enabled separately under **Settings → Dashboard →
Browser Price Alerts** and need no broker at all.

## Move alerts

Big-move detection for holdings and for the portfolio as a whole, with two
distinct trigger kinds:

- **Threshold** — the day change crosses a configured level (default 5%), with
  **escalation**: each further step (default 3%) alerts again, so a stock in
  free-fall does not go quiet after the first message.
- **Spike** — a sharp move inside a short rolling window (default 2% in
  30 minutes), which catches an intraday shock a day-change threshold would miss.
  It is measured on the price actually trading — the pre-/post-market print
  outside the regular session — and a stock with no live print for the current
  session is skipped rather than compared against a stale close.

Options: **watch crypto 24/7** (on by default — crypto does not keep market
hours) and **cover after hours**.

## News alerts

Watches headlines for your holdings and, optionally, the broad market. Defaults
to **breaking only**, with a lookback window (6 hours), a cap on alerts per run
(5) and a 15-minute check interval. Stories already seen are remembered so the
same headline does not arrive twice.

Stories from **The Motley Fool** are never sent, including copies republished
by Nasdaq and others that still name it in the source, author, link or text.

## Earnings alerts

Reminds you a configurable number of days before a holding reports (default: 1),
and optionally follows up with the **results** once they are out.

## Dividend alerts

Reminders for **ex-dividend** and **payment** dates on your holdings, a
configurable number of days ahead (default: 3).

## IPO alerts

- **IPO reminders** — for IPOs on your watchlist, ahead of the pricing date
  (default: 1 day, enabled by default).
- **IPO announcements** — a notification when a new IPO appears on the calendar.

See [IPO calendar](/features/ipo-calendar).

## Trading summaries

Three recaps per trading day — **9:35 ET**, **12:30 ET** and the **close** —
covering how the portfolio did and your top holdings (3, 5 or 10). A summary
whose slot passed while the backend was down is delivered when it comes back up
rather than skipped.

## Quiet hours

Overnight windows where notifications are held back. Configure a start and end
hour, and pick a mode:

| Mode | Behaviour |
|---|---|
| **Digest** | Hold messages and release them together when the window ends |
| **Suppress** | Drop them entirely |

**Let big moves through** overrides the window for anything above a critical
threshold (default 10%), so a real emergency still wakes you. Held messages can
be flushed manually.

## Notification history

The **Notifications** page lists everything that fired, newest first and
grouped by day, so you can see what
happened while you were away — and confirm a service is working before you
trust it. Each entry says which channel it reached (MQTT, phone or both). With
no channel on nothing is sent, but alerts and reminders that fire are still
recorded here as "Not sent — no channel", and the page says so.
History can be cleared or pruned.

## Transport: MQTT

Configure the broker once under **Settings → Alert Notifications**:

| Field | Notes |
|---|---|
| Broker URL | `mqtt://host:1883` or `mqtts://host:8883` |
| Username / Password | Optional |
| Topic | Default `portfolio-dashboard/alerts` |
| QoS | 0 or 1 |
| Retain | Whether the broker keeps the last message |

Each service can publish to its own topic — `portfolio-dashboard/news`,
`/earnings`, `/dividends`, `/summary`, `/ipo-announcements` — so subscribers can
filter by category.

The connection is a single persistent client with automatic reconnect. **Failures
never throw into the app**: a message published while the broker is unreachable
is logged as dropped, so a dead broker degrades your alerts, not your dashboard.

::: tip Wiring it to Home Assistant
Point the app at your existing MQTT broker and subscribe to
`portfolio-dashboard/#`. Every payload carries a title and a message, so a
notify automation needs no parsing.
:::

## Transport: phone

Choose **Phone** (or **MQTT and phone**) under **Settings → Alert
Notifications**, then press **Enable on this device** in the installed app on
your phone. Each device you enable is listed there and can be removed. The
phone counts as a channel only once at least one device is enabled.

The backend sends each notification as a Web Push message through the
browser's push service (Google's, for Chrome on Android), which delivers it
even when the app is closed. The phone never calls back to the app's server
to receive it, so delivery is the same at home and away. Opening the page a
notification links to needs the app to be reachable.

Tapping a notification opens what it is about:

| Notification | Opens |
|---|---|
| Price alert, holding move or spike, earnings, dividend | **Research** for that symbol |
| Portfolio move | **Dashboard** |
| News | The article, in the browser (Research for the symbol if there's no link) |
| IPO reminder or announcement | That IPO's page (the **IPO Calendar** if it has no symbol yet) |
| Daily summary | **Today** |
| Quiet-hours digest, test | **Notifications** |

- The payload (title and message) is encrypted for each device, so the push
  service can't read it.
- A phone that is offline gets the notification when it reconnects, for up to
  4 hours; after that it is only in the history.
- A device whose subscription has expired (app reinstalled, site data cleared,
  permission revoked) is removed automatically. On open, the app signs a
  device back up if the browser dropped its subscription.
- Enabling needs the app's https address; opened over plain http (a LAN IP)
  it can't subscribe.
- The quiet-hours digest goes to the phone as one notification with the
  counts; the item list stays MQTT-only.

## Defaults and cadences

Every service's default interval, threshold and topic is tabulated in
[Background services](/reference/background-services).

## Related

- [Troubleshooting → Notifications never arrive](/guide/troubleshooting#notifications-never-arrive)
- [REST API](/reference/rest-api#alerts)
