import { SchemaType } from '../utils/mongoModel';
import { readSettings, writeSettings } from '../utils/settings';

export type RebalanceTarget = {
  symbol: string;
  targetPercent: number;
};

export interface IRebalanceTargetConfig {
  targets: RebalanceTarget[];
}

const RebalanceTargetConfigSchema: SchemaType = {
  targets: { type: Array, required: false },
};

const normalizeTargets = (raw: unknown): RebalanceTarget[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (t): t is RebalanceTarget => !!t && typeof t.symbol === 'string' && Number.isFinite(Number(t.targetPercent))
    )
    .map((t) => ({ symbol: t.symbol.toUpperCase(), targetPercent: +Number(t.targetPercent).toFixed(2) }));
};

export async function getRebalanceTargetConfig(): Promise<IRebalanceTargetConfig> {
  const existing = await readSettings<IRebalanceTargetConfig>('rebalance_target', RebalanceTargetConfigSchema);
  return { targets: normalizeTargets(existing?.targets) };
}

export async function saveRebalanceTargetConfig(config: IRebalanceTargetConfig): Promise<IRebalanceTargetConfig> {
  const targets = normalizeTargets(config.targets);
  await writeSettings('rebalance_target', RebalanceTargetConfigSchema, { targets });
  return { targets };
}
