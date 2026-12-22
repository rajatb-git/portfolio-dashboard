import { SchemaType } from '../utils/mongoModel';
import { readSettings, writeSettings } from '../utils/settings';

export interface IMqttConfig {
  enabled: boolean;
  url: string; // mqtt:// or mqtts://host:port
  username: string;
  password: string;
  topic: string;
  qos: 0 | 1;
  retain: boolean;
}

// Web Push to the installed app on the user's own devices.
export interface IPushConfig {
  enabled: boolean;
}

export interface INotificationConfig {
  mqtt: IMqttConfig;
  push: IPushConfig;
}

const NotificationConfigSchema: SchemaType = {
  mqtt: { type: Object, required: true },
  push: { type: Object, required: false },
};

export const DEFAULT_NOTIFICATION_CONFIG: INotificationConfig = {
  mqtt: {
    enabled: false,
    url: '',
    username: '',
    password: '',
    topic: 'portfolio-dashboard/alerts',
    qos: 1,
    retain: false,
  },
  push: { enabled: false },
};

const VALID_QOS = [0, 1];

function normalizeMqtt(raw: Partial<IMqttConfig> | undefined): IMqttConfig {
  const d = DEFAULT_NOTIFICATION_CONFIG.mqtt;
  const qos = Number(raw?.qos);
  return {
    enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : d.enabled,
    url: raw?.url ?? d.url,
    username: raw?.username ?? d.username,
    password: raw?.password ?? d.password,
    topic: raw?.topic || d.topic,
    qos: (VALID_QOS.includes(qos) ? qos : d.qos) as 0 | 1,
    retain: typeof raw?.retain === 'boolean' ? raw.retain : d.retain,
  };
}

function normalizePush(raw: Partial<IPushConfig> | undefined): IPushConfig {
  return { enabled: raw?.enabled === true };
}

export async function getNotificationConfig(): Promise<INotificationConfig> {
  const existing = await readSettings<INotificationConfig>('notification', NotificationConfigSchema);
  if (existing) return { mqtt: normalizeMqtt(existing.mqtt), push: normalizePush(existing.push) };
  return DEFAULT_NOTIFICATION_CONFIG;
}

export async function saveNotificationConfig(config: INotificationConfig): Promise<INotificationConfig> {
  const mqtt = normalizeMqtt(config.mqtt);
  const push = normalizePush(config.push);
  await writeSettings('notification', NotificationConfigSchema, { mqtt, push });
  return { mqtt, push };
}

const PASSWORD_MASK = '••••••••';

export function maskNotificationConfig(config: INotificationConfig): INotificationConfig {
  return { ...config, mqtt: { ...config.mqtt, password: config.mqtt.password ? PASSWORD_MASK : '' } };
}

export function isMaskedPassword(value: string): boolean {
  return value.startsWith('••');
}
