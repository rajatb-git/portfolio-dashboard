import { SchemaType } from '../utils/mongoModel';
import { readSettings, writeSettings } from '../utils/settings';

export interface IIpoAnnouncementConfig {
  enabled: boolean;
  // MQTT topic new-IPO announcements are published to. Kept separate from the
  // reminder/alert topics so subscribers can route announcements differently.
  topic: string;
}

const IpoAnnouncementConfigSchema: SchemaType = {
  enabled: { type: Boolean, required: true },
  topic: { type: String, required: false },
};

export const DEFAULT_IPO_ANNOUNCEMENT_CONFIG: IIpoAnnouncementConfig = {
  enabled: false,
  topic: 'portfolio-dashboard/ipo-announcements',
};

export async function getIpoAnnouncementConfig(): Promise<IIpoAnnouncementConfig> {
  const existing = await readSettings<IIpoAnnouncementConfig>('ipo_announcement', IpoAnnouncementConfigSchema);
  if (existing) {
    const d = DEFAULT_IPO_ANNOUNCEMENT_CONFIG;
    return {
      enabled: typeof existing.enabled === 'boolean' ? existing.enabled : d.enabled,
      topic: existing.topic || d.topic,
    };
  }
  return DEFAULT_IPO_ANNOUNCEMENT_CONFIG;
}

export async function saveIpoAnnouncementConfig(config: IIpoAnnouncementConfig): Promise<IIpoAnnouncementConfig> {
  await writeSettings('ipo_announcement', IpoAnnouncementConfigSchema, config);
  return config;
}
