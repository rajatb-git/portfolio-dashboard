import { SchemaType } from '../utils/mongoModel';
import { readSettings, writeSettings } from '../utils/settings';

export interface IIpoReminderConfig {
  enabled: boolean;
  daysBefore: number;
}

const IpoReminderConfigSchema: SchemaType = {
  enabled: { type: Boolean, required: true },
  daysBefore: { type: Number, required: true },
};

export const VALID_DAYS_BEFORE = [0, 1, 2, 3, 7];

export const DEFAULT_IPO_REMINDER_CONFIG: IIpoReminderConfig = {
  enabled: true,
  daysBefore: 1,
};

export async function getIpoReminderConfig(): Promise<IIpoReminderConfig> {
  const existing = await readSettings<IIpoReminderConfig>('ipo_reminder', IpoReminderConfigSchema);
  if (existing) {
    return {
      enabled: existing.enabled,
      daysBefore:
        typeof existing.daysBefore === 'number' ? existing.daysBefore : DEFAULT_IPO_REMINDER_CONFIG.daysBefore,
    };
  }
  return DEFAULT_IPO_REMINDER_CONFIG;
}

export async function saveIpoReminderConfig(config: IIpoReminderConfig): Promise<IIpoReminderConfig> {
  await writeSettings('ipo_reminder', IpoReminderConfigSchema, config);
  return config;
}
