import crypto from 'node:crypto';
import { SchemaType } from '../utils/mongoModel';
import { readSettings, writeSettings } from '../utils/settings';

// Settings for the MCP server (router/mcp.route.ts). Only a hash of the access
// key is stored, so the key itself is shown once, when it is generated.

interface IMcpConfig {
  enabled: boolean;
  keyHash: string;
  keyCreatedAt: string;
}

export type McpStatus = { enabled: boolean; hasKey: boolean; keyCreatedAt: string };

const McpConfigSchema: SchemaType = {
  enabled: { type: Boolean, required: true },
  keyHash: { type: String, required: false },
  keyCreatedAt: { type: String, required: false },
};

const hashKey = (key: string) => crypto.createHash('sha256').update(key).digest('hex');

async function getMcpConfig(): Promise<IMcpConfig> {
  const saved = await readSettings<IMcpConfig>('mcp', McpConfigSchema);
  return {
    enabled: saved?.enabled === true,
    keyHash: saved?.keyHash ?? '',
    keyCreatedAt: saved?.keyCreatedAt ?? '',
  };
}

function toStatus(config: IMcpConfig): McpStatus {
  return { enabled: config.enabled, hasKey: config.keyHash !== '', keyCreatedAt: config.keyCreatedAt };
}

export async function getMcpStatus(): Promise<McpStatus> {
  return toStatus(await getMcpConfig());
}

export async function setMcpEnabled(enabled: boolean): Promise<McpStatus> {
  const config = { ...(await getMcpConfig()), enabled };
  await writeSettings('mcp', McpConfigSchema, config);
  return toStatus(config);
}

/** Makes a new access key, replacing the old one. */
export async function generateMcpKey(): Promise<McpStatus & { key: string }> {
  const key = `pd_mcp_${crypto.randomBytes(32).toString('base64url')}`;
  const config = { ...(await getMcpConfig()), keyHash: hashKey(key), keyCreatedAt: new Date().toISOString() };
  await writeSettings('mcp', McpConfigSchema, config);
  return { ...toStatus(config), key };
}

export async function isValidMcpKey(key: string): Promise<boolean> {
  const { keyHash } = await getMcpConfig();
  if (!key || !keyHash) return false;
  return crypto.timingSafeEqual(Buffer.from(hashKey(key), 'hex'), Buffer.from(keyHash, 'hex'));
}
