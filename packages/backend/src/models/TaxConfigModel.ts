import { SchemaType } from '../utils/mongoModel';
import { readSettings, writeSettings } from '../utils/settings';

// Marginal rates, in percent, used for every tax estimate in the app.
export interface ITaxConfig {
  shortTermRate: number;
  longTermRate: number;
  stateRate: number;
}

const TaxConfigSchema: SchemaType = {
  shortTermRate: { type: Number, required: false },
  longTermRate: { type: Number, required: false },
  stateRate: { type: Number, required: false },
};

const DEFAULT_TAX_CONFIG: ITaxConfig = {
  shortTermRate: 24,
  longTermRate: 15,
  stateRate: 0,
};

const rateOr = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

export async function getTaxConfig(): Promise<ITaxConfig> {
  const existing = await readSettings<ITaxConfig>('tax', TaxConfigSchema);
  if (!existing) return DEFAULT_TAX_CONFIG;
  return {
    shortTermRate: rateOr(existing.shortTermRate, DEFAULT_TAX_CONFIG.shortTermRate),
    longTermRate: rateOr(existing.longTermRate, DEFAULT_TAX_CONFIG.longTermRate),
    stateRate: rateOr(existing.stateRate, DEFAULT_TAX_CONFIG.stateRate),
  };
}

export async function saveTaxConfig(config: ITaxConfig): Promise<ITaxConfig> {
  await writeSettings('tax', TaxConfigSchema, config);
  return config;
}
