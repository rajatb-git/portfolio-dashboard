import { SchemaType } from '../utils/mongoModel';
import { readSettings, writeSettings } from '../utils/settings';

export interface IPortfolioGoalConfig {
  label: string;
  targetValue: number;
  targetDate: string | null; // YYYY-MM-DD, optional deadline
}

const PortfolioGoalConfigSchema: SchemaType = {
  label: { type: String, required: true },
  targetValue: { type: Number, required: true },
  targetDate: { type: String, required: false },
};

export const DEFAULT_PORTFOLIO_GOAL_CONFIG: IPortfolioGoalConfig = {
  label: 'Portfolio Goal',
  targetValue: 0,
  targetDate: null,
};

export async function getPortfolioGoalConfig(): Promise<IPortfolioGoalConfig> {
  const existing = await readSettings<IPortfolioGoalConfig>('portfolio_goal', PortfolioGoalConfigSchema);
  if (existing) {
    return {
      label: existing.label || DEFAULT_PORTFOLIO_GOAL_CONFIG.label,
      targetValue: typeof existing.targetValue === 'number' ? existing.targetValue : 0,
      targetDate: existing.targetDate ?? null,
    };
  }
  return DEFAULT_PORTFOLIO_GOAL_CONFIG;
}

export async function savePortfolioGoalConfig(config: IPortfolioGoalConfig): Promise<IPortfolioGoalConfig> {
  await writeSettings('portfolio_goal', PortfolioGoalConfigSchema, config);
  return config;
}
