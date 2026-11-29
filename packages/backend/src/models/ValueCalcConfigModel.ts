import { SchemaType } from '../utils/mongoModel';
import { readSettings, writeSettings } from '../utils/settings';

export interface IValueCalcConfig {
  enabled: boolean;
  intervalMinutes: number;
}

const ValueCalcConfigSchema: SchemaType = {
  enabled: { type: Boolean, required: true },
  intervalMinutes: { type: Number, required: true },
};

export const DEFAULT_VALUE_CALC_CONFIG: IValueCalcConfig = {
  enabled: false,
  intervalMinutes: 15,
};

export async function getValueCalcConfig(): Promise<IValueCalcConfig> {
  const existing = await readSettings<IValueCalcConfig>('value_calc', ValueCalcConfigSchema);
  if (existing) {
    return {
      enabled: existing.enabled,
      intervalMinutes:
        typeof existing.intervalMinutes === 'number'
          ? existing.intervalMinutes
          : DEFAULT_VALUE_CALC_CONFIG.intervalMinutes,
    };
  }
  return DEFAULT_VALUE_CALC_CONFIG;
}

export async function saveValueCalcConfig(config: IValueCalcConfig): Promise<IValueCalcConfig> {
  await writeSettings('value_calc', ValueCalcConfigSchema, config);
  return config;
}
