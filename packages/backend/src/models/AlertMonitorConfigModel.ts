import { SchemaType } from '../utils/mongoModel';
import { readSettings, writeSettings } from '../utils/settings';

export interface IAlertMonitorConfig {
  enabled: boolean;
  intervalMinutes: number;
}

const AlertMonitorConfigSchema: SchemaType = {
  enabled: { type: Boolean, required: true },
  intervalMinutes: { type: Number, required: true },
};

// Alerts are useless without the monitor, so it defaults to ON.
export const DEFAULT_ALERT_MONITOR_CONFIG: IAlertMonitorConfig = {
  enabled: true,
  intervalMinutes: 5,
};

export async function getAlertMonitorConfig(): Promise<IAlertMonitorConfig> {
  const existing = await readSettings<IAlertMonitorConfig>('alert_monitor', AlertMonitorConfigSchema);
  if (existing) {
    return {
      enabled: existing.enabled,
      intervalMinutes:
        typeof existing.intervalMinutes === 'number'
          ? existing.intervalMinutes
          : DEFAULT_ALERT_MONITOR_CONFIG.intervalMinutes,
    };
  }
  return DEFAULT_ALERT_MONITOR_CONFIG;
}

export async function saveAlertMonitorConfig(config: IAlertMonitorConfig): Promise<IAlertMonitorConfig> {
  await writeSettings('alert_monitor', AlertMonitorConfigSchema, config);
  return config;
}
