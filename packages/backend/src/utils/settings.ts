import { DEFAULT_MONGO_DB_NAME, getMongoDb } from './mongoClient';
import { ISkewerModel, MongoModel, SchemaType } from './mongoModel';
import { logger } from './winston';

const SETTINGS_COLLECTION = 'settings';

let legacyMigration: Promise<string[]> | null = null;

// Reads wait for the old collections to be moved in, so a Mongo outage at boot
// can never serve defaults (and an unlocked lock) while the real values still
// sit in the old collections. A failed attempt is retried on the next call.
function ensureLegacyMigrated(): Promise<string[]> {
  if (!legacyMigration) {
    legacyMigration = migrateLegacyConfig(DEFAULT_MONGO_DB_NAME, { overwrite: false }).catch((err) => {
      legacyMigration = null;
      throw err;
    });
  }
  return legacyMigration;
}

export async function readSettings<T>(key: string, schema: SchemaType): Promise<T | undefined> {
  await ensureLegacyMigrated();
  const model = await new MongoModel<ISkewerModel>(SETTINGS_COLLECTION, schema).initialize();
  return model.findById(key) as T | undefined;
}

export async function writeSettings<T extends object>(key: string, schema: SchemaType, value: T): Promise<void> {
  await ensureLegacyMigrated();
  const model = new MongoModel<ISkewerModel>(SETTINGS_COLLECTION, schema);
  await model.insertOrUpdate(value, key);
}

// Each setting used to live in its own single-document collection.
const LEGACY_CONFIG_KEYS: Record<string, string> = {
  ai_config: 'ai',
  lock_config: 'lock',
  alert_monitor_config: 'alert_monitor',
  dividend_watch_config: 'dividend_watch',
  earnings_reminder_config: 'earnings_reminder',
  ipo_announcement_config: 'ipo_announcement',
  ipo_reminder_config: 'ipo_reminder',
  move_alert_config: 'move_alert',
  news_watch_config: 'news_watch',
  notification_config: 'notification',
  portfolio_goal_config: 'portfolio_goal',
  quiet_hours_config: 'quiet_hours',
  rebalance_target_config: 'rebalance_target',
  scheduled_backup_config: 'scheduled_backup',
  tax_config: 'tax',
  trading_summary_config: 'trading_summary',
  value_calc_config: 'value_calc',
};

function parseTargets(targetsJson: unknown): unknown[] {
  try {
    const targets = JSON.parse(String(targetsJson ?? '[]'));
    return Array.isArray(targets) ? targets : [];
  } catch (err: any) {
    logger.log({
      level: 'error',
      label: 'SettingsMigration',
      message: `Failed to parse rebalance targets: ${err.message}`,
    });
    return [];
  }
}

function toSettingsFields(collection: string, fields: Record<string, any>): Record<string, any> {
  if (collection === 'notification_config') {
    return {
      mqtt: {
        enabled: fields.mqttEnabled,
        url: fields.mqttUrl,
        username: fields.mqttUsername,
        password: fields.mqttPassword,
        topic: fields.mqttTopic,
        qos: fields.mqttQos,
        retain: fields.mqttRetain,
      },
    };
  }
  if (collection === 'rebalance_target_config') return { targets: parseTargets(fields.targetsJson) };
  return fields;
}

// Moves any old per-setting collections into `settings` and drops them. With
// overwrite off (server startup) an existing settings doc wins; with it on (a
// backup restore) the restored legacy doc wins, since restoring is the point.
export async function migrateLegacyConfig(dbName: string, options: { overwrite: boolean }): Promise<string[]> {
  const db = await getMongoDb(dbName);
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name));
  const settings = db.collection<{ _id: string } & Record<string, any>>(SETTINGS_COLLECTION);
  const migrated: string[] = [];

  for (const [collection, key] of Object.entries(LEGACY_CONFIG_KEYS)) {
    if (!existing.has(collection)) continue;

    const legacy = await db.collection(collection).findOne({});
    if (legacy) {
      const { _id, id, createdAt, updatedAt, ...fields } = legacy;
      const now = new Date().toISOString();
      const doc = { ...toSettingsFields(collection, fields), id: key, createdAt: createdAt || now, updatedAt: now };
      if (options.overwrite) {
        await settings.replaceOne({ _id: key }, doc, { upsert: true });
        migrated.push(key);
      } else {
        const result = await settings.updateOne({ _id: key }, { $setOnInsert: doc }, { upsert: true });
        if (result.upsertedCount) migrated.push(key);
      }
    }
    await db.collection(collection).drop();
  }

  if (migrated.length) {
    logger.log({ level: 'info', label: 'SettingsMigration', message: `Moved into settings: ${migrated.join(', ')}` });
  }
  return migrated;
}
