import webpush from 'web-push';
import { PushSubscriptionDBModel } from '../models/PushSubscriptionModel';
import type { SchemaType } from '../utils/mongoModel';
import { readSettings, writeSettings } from '../utils/settings';
import { logger } from '../utils/winston';

const LABEL = 'PushSender';

// Push services ask for a sender contact; nothing personal goes here.
const VAPID_SUBJECT = 'mailto:portfolio-dashboard@example.com';
// How long the push service holds a notification while the phone is offline. Past
// that a price alert is stale, and the Notifications page still lists it.
const TTL_SECONDS = 4 * 60 * 60;

type VapidKeys = { publicKey: string; privateKey: string };

const VapidSchema: SchemaType = {
  publicKey: { type: String, required: true },
  privateKey: { type: String, required: true },
};

// url is where tapping the notification goes: an app path, or a web page for news.
export type PushMessage = { title: string; message: string; kind: string; url: string };

let enabled = false;

export function configurePush(on: boolean): void {
  enabled = on;
}

// The phone only counts as a channel while it is switched on and a device is registered.
export async function hasPushDevices(): Promise<boolean> {
  if (!enabled) return false;
  const model = await PushSubscriptionDBModel().initialize();
  return model.countAll() > 0;
}

// Made on first use and kept: new keys would cut off every registered device.
async function getVapidKeys(): Promise<VapidKeys> {
  const existing = await readSettings<VapidKeys>('web_push', VapidSchema);
  if (existing?.publicKey && existing.privateKey) {
    return { publicKey: existing.publicKey, privateKey: existing.privateKey };
  }
  const keys = webpush.generateVAPIDKeys();
  await writeSettings('web_push', VapidSchema, keys);
  return keys;
}

export async function getVapidPublicKey(): Promise<string> {
  return (await getVapidKeys()).publicKey;
}

// Sends to every registered device and resolves true when at least one got it.
// The payload is encrypted for each device, so the push service can't read it.
async function sendPush(msg: PushMessage): Promise<boolean> {
  const vapid = await getVapidKeys();
  const model = await PushSubscriptionDBModel().initialize();
  const body = JSON.stringify(msg);

  const results = await Promise.all(
    model.getAllRecords().map(async (sub) => {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, body, {
          vapidDetails: { subject: VAPID_SUBJECT, ...vapid },
          TTL: TTL_SECONDS,
          urgency: 'high',
        });
        return true;
      } catch (err: any) {
        // 404/410 means the browser dropped this subscription for good.
        if (err.statusCode === 404 || err.statusCode === 410) {
          logger.log({ level: 'warn', label: LABEL, message: `Removing ${sub.device}: its subscription has expired` });
          await model.deleteById(sub.id).catch((deleteErr) =>
            logger.log({
              level: 'error',
              label: LABEL,
              message: `Failed to remove ${sub.device}: ${deleteErr.message}`,
            })
          );
        } else {
          logger.log({
            level: 'error',
            label: LABEL,
            message: `Push to ${sub.device} failed: ${err.statusCode ?? ''} ${err.body || err.message}`,
          });
        }
        return false;
      }
    })
  );
  return results.includes(true);
}

// undefined when the phone channel isn't in use, so callers can tell "not used" from "failed". Never throws.
export async function pushIfOn(msg: PushMessage): Promise<boolean | undefined> {
  try {
    if (!(await hasPushDevices())) return undefined;
    return await sendPush(msg);
  } catch (err: any) {
    logger.log({ level: 'error', label: LABEL, message: `Push failed: ${err.message}` });
    return false;
  }
}
