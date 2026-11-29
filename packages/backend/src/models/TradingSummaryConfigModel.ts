import { SchemaType } from '../utils/mongoModel';
import { readSettings, writeSettings } from '../utils/settings';

export interface ITradingSummaryConfig {
  enabled: boolean;
  // How many of the largest holdings (by market value) to report movement for.
  topHoldingsCount: number;
  // MQTT topic the daily summaries are published to. Kept separate from the alert
  // topic so subscribers can route summaries and alerts differently.
  topic: string;
}

const TradingSummaryConfigSchema: SchemaType = {
  enabled: { type: Boolean, required: true },
  topHoldingsCount: { type: Number, required: true },
  topic: { type: String, required: false },
};

export const DEFAULT_TRADING_SUMMARY_CONFIG: ITradingSummaryConfig = {
  enabled: false,
  topHoldingsCount: 5,
  topic: 'portfolio-dashboard/summary',
};

export const VALID_TOP_HOLDINGS_COUNTS = [3, 5, 10];

export async function getTradingSummaryConfig(): Promise<ITradingSummaryConfig> {
  const existing = await readSettings<ITradingSummaryConfig>('trading_summary', TradingSummaryConfigSchema);
  if (existing) {
    const d = DEFAULT_TRADING_SUMMARY_CONFIG;
    return {
      enabled: typeof existing.enabled === 'boolean' ? existing.enabled : d.enabled,
      topHoldingsCount: typeof existing.topHoldingsCount === 'number' ? existing.topHoldingsCount : d.topHoldingsCount,
      topic: existing.topic || d.topic,
    };
  }
  return DEFAULT_TRADING_SUMMARY_CONFIG;
}

export async function saveTradingSummaryConfig(config: ITradingSummaryConfig): Promise<ITradingSummaryConfig> {
  await writeSettings('trading_summary', TradingSummaryConfigSchema, config);
  return config;
}
