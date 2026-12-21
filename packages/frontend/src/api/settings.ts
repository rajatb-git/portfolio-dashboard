import { DB_HOST } from '@/config';
import { catchCustomError } from './apiUtil';
import axios from './axios';

export type LockStatus = { enabled: boolean; idleTimeoutMinutes: number };

export type LockSavePayload = {
  enabled: boolean;
  code?: string;
  currentCode?: string;
  idleTimeoutMinutes?: number;
};

export type ValueCalcConfig = {
  enabled: boolean;
  intervalMinutes: number;
};

export type AlertMonitorConfig = {
  enabled: boolean;
  intervalMinutes: number;
};

export type MoveAlertConfig = {
  enabled: boolean;
  intervalMinutes: number;
  thresholdPercent: number;
  escalationStepPercent: number;
  spikePercent: number;
  spikeWindowMinutes: number;
  cryptoAlwaysOn: boolean;
  includeAfterHours: boolean;
};

export type NewsWatchConfig = {
  enabled: boolean;
  intervalMinutes: number;
  topic: string;
  watchHoldings: boolean;
  watchMarket: boolean;
  breakingOnly: boolean;
  maxPerRun: number;
  lookbackHours: number;
};

export type NewsWatchTestResult = { ok: boolean; channelEnabled: boolean };

export type QuietHoursConfig = {
  enabled: boolean;
  startHour: number;
  endHour: number;
  mode: 'suppress' | 'digest';
  allowCritical: boolean;
  criticalThresholdPercent: number;
};

export type EarningsReminderConfig = {
  enabled: boolean;
  daysBefore: number;
  notifyResults: boolean;
  topic: string;
};

export type DividendWatchConfig = {
  enabled: boolean;
  daysBefore: number;
  notifyExDate: boolean;
  notifyPayment: boolean;
  topic: string;
};

export type SimpleTestResult = { ok: boolean };

export type IpoReminderConfig = {
  enabled: boolean;
  daysBefore: number;
};

export type IpoAnnouncementConfig = {
  enabled: boolean;
  topic: string;
};

export type IpoAnnouncementTestResult = { ok: boolean; channelEnabled: boolean };

export type MqttConfig = {
  enabled: boolean;
  url: string;
  username: string;
  password: string;
  topic: string;
  qos: 0 | 1;
  retain: boolean;
};

export type NotificationConfig = { mqtt: MqttConfig; push: { enabled: boolean } };

type ChannelTestResult = { enabled: boolean; ok: boolean; error?: string };
export type NotificationTestResult = { mqtt: ChannelTestResult; push: ChannelTestResult };

export type PushDevice = { id: string; device: string; endpoint: string; createdAt: string };

export type TradingSummaryConfig = {
  enabled: boolean;
  topHoldingsCount: number;
  topic: string;
};

export type TradingSummaryTestResult = { published: number; channelEnabled: boolean };

export type ScheduledBackupConfig = {
  enabled: boolean;
  intervalHours: number;
  retentionCount: number;
};

export type BackupFile = { file: string; size: number; createdAt: string };

export type DemoModeStatus = { enabled: boolean };

export type McpStatus = { enabled: boolean; hasKey: boolean; keyCreatedAt: string };

export type McpKey = McpStatus & { key: string };

export default class SettingsAPI {
  // Asks a candidate backend URL for its health check before Settings switches to it.
  checkBackend = async (host: string): Promise<{ status: string }> =>
    axios
      .get(`${host}/health`, { timeout: 5000 })
      .then((response) => response.data)
      .catch(catchCustomError);

  getLock = async (): Promise<LockStatus> =>
    axios
      .get(DB_HOST + '/settings/lock')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveLock = async (payload: LockSavePayload): Promise<LockStatus> =>
    axios
      .post(DB_HOST + '/settings/lock', payload)
      .then((response) => response.data)
      .catch(catchCustomError);

  getMcp = async (): Promise<McpStatus> =>
    axios
      .get(DB_HOST + '/settings/mcp')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveMcp = async (payload: { enabled: boolean }): Promise<McpStatus> =>
    axios
      .post(DB_HOST + '/settings/mcp', payload)
      .then((response) => response.data)
      .catch(catchCustomError);

  generateMcpKey = async (): Promise<McpKey> =>
    axios
      .post(DB_HOST + '/settings/mcp/key')
      .then((response) => response.data)
      .catch(catchCustomError);

  getValueCalcConfig = async (): Promise<ValueCalcConfig> =>
    axios
      .get(DB_HOST + '/settings/value-calc')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveValueCalcConfig = async (payload: ValueCalcConfig): Promise<ValueCalcConfig> =>
    axios
      .post(DB_HOST + '/settings/value-calc', payload)
      .then((response) => response.data)
      .catch(catchCustomError);

  getAlertMonitorConfig = async (): Promise<AlertMonitorConfig> =>
    axios
      .get(DB_HOST + '/settings/alerts-monitor')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveAlertMonitorConfig = async (payload: AlertMonitorConfig): Promise<AlertMonitorConfig> =>
    axios
      .post(DB_HOST + '/settings/alerts-monitor', payload)
      .then((response) => response.data)
      .catch(catchCustomError);

  getMoveAlertConfig = async (): Promise<MoveAlertConfig> =>
    axios
      .get(DB_HOST + '/settings/move-alert')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveMoveAlertConfig = async (payload: MoveAlertConfig): Promise<MoveAlertConfig> =>
    axios
      .post(DB_HOST + '/settings/move-alert', payload)
      .then((response) => response.data)
      .catch(catchCustomError);

  getNewsWatchConfig = async (): Promise<NewsWatchConfig> =>
    axios
      .get(DB_HOST + '/settings/news-watch')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveNewsWatchConfig = async (payload: NewsWatchConfig): Promise<NewsWatchConfig> =>
    axios
      .post(DB_HOST + '/settings/news-watch', payload)
      .then((response) => response.data)
      .catch(catchCustomError);

  sendNewsWatchTest = async (): Promise<NewsWatchTestResult> =>
    axios
      .post(DB_HOST + '/settings/news-watch/test')
      .then((response) => response.data)
      .catch(catchCustomError);

  getQuietHoursConfig = async (): Promise<QuietHoursConfig> =>
    axios
      .get(DB_HOST + '/settings/quiet-hours')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveQuietHoursConfig = async (payload: QuietHoursConfig): Promise<QuietHoursConfig> =>
    axios
      .post(DB_HOST + '/settings/quiet-hours', payload)
      .then((response) => response.data)
      .catch(catchCustomError);

  flushQuietHours = async (): Promise<{ flushed: number }> =>
    axios
      .post(DB_HOST + '/settings/quiet-hours/flush')
      .then((response) => response.data)
      .catch(catchCustomError);

  getEarningsReminderConfig = async (): Promise<EarningsReminderConfig> =>
    axios
      .get(DB_HOST + '/settings/earnings-reminder')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveEarningsReminderConfig = async (payload: EarningsReminderConfig): Promise<EarningsReminderConfig> =>
    axios
      .post(DB_HOST + '/settings/earnings-reminder', payload)
      .then((response) => response.data)
      .catch(catchCustomError);

  sendEarningsReminderTest = async (): Promise<SimpleTestResult> =>
    axios
      .post(DB_HOST + '/settings/earnings-reminder/test')
      .then((response) => response.data)
      .catch(catchCustomError);

  getDividendWatchConfig = async (): Promise<DividendWatchConfig> =>
    axios
      .get(DB_HOST + '/settings/dividend-watch')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveDividendWatchConfig = async (payload: DividendWatchConfig): Promise<DividendWatchConfig> =>
    axios
      .post(DB_HOST + '/settings/dividend-watch', payload)
      .then((response) => response.data)
      .catch(catchCustomError);

  sendDividendWatchTest = async (): Promise<SimpleTestResult> =>
    axios
      .post(DB_HOST + '/settings/dividend-watch/test')
      .then((response) => response.data)
      .catch(catchCustomError);

  getIpoReminderConfig = async (): Promise<IpoReminderConfig> =>
    axios
      .get(DB_HOST + '/settings/ipo-reminder')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveIpoReminderConfig = async (payload: IpoReminderConfig): Promise<IpoReminderConfig> =>
    axios
      .post(DB_HOST + '/settings/ipo-reminder', payload)
      .then((response) => response.data)
      .catch(catchCustomError);

  getIpoAnnouncementConfig = async (): Promise<IpoAnnouncementConfig> =>
    axios
      .get(DB_HOST + '/settings/ipo-announcement')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveIpoAnnouncementConfig = async (payload: IpoAnnouncementConfig): Promise<IpoAnnouncementConfig> =>
    axios
      .post(DB_HOST + '/settings/ipo-announcement', payload)
      .then((response) => response.data)
      .catch(catchCustomError);

  testIpoAnnouncement = async (): Promise<IpoAnnouncementTestResult> =>
    axios
      .post(DB_HOST + '/settings/ipo-announcement/test')
      .then((response) => response.data)
      .catch(catchCustomError);

  getNotificationConfig = async (): Promise<NotificationConfig> =>
    axios
      .get(DB_HOST + '/settings/notifications')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveNotificationConfig = async (payload: NotificationConfig): Promise<NotificationConfig> =>
    axios
      .post(DB_HOST + '/settings/notifications', payload)
      .then((response) => response.data)
      .catch(catchCustomError);

  testNotification = async (): Promise<NotificationTestResult> =>
    axios
      .post(DB_HOST + '/settings/notifications/test')
      .then((response) => response.data)
      .catch(catchCustomError);

  getPushKey = async (): Promise<{ publicKey: string }> =>
    axios
      .get(DB_HOST + '/settings/push/key')
      .then((response) => response.data)
      .catch(catchCustomError);

  getPushDevices = async (): Promise<PushDevice[]> =>
    axios
      .get(DB_HOST + '/settings/push/devices')
      .then((response) => response.data)
      .catch(catchCustomError);

  addPushDevice = async (subscription: PushSubscriptionJSON, device: string): Promise<PushDevice> =>
    axios
      .post(DB_HOST + '/settings/push/devices', { subscription, device })
      .then((response) => response.data)
      .catch(catchCustomError);

  removePushDevice = async (id: string): Promise<{ deleted: string }> =>
    axios
      .delete(DB_HOST + '/settings/push/devices/' + encodeURIComponent(id))
      .then((response) => response.data)
      .catch(catchCustomError);

  getTradingSummaryConfig = async (): Promise<TradingSummaryConfig> =>
    axios
      .get(DB_HOST + '/settings/trading-summary')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveTradingSummaryConfig = async (payload: TradingSummaryConfig): Promise<TradingSummaryConfig> =>
    axios
      .post(DB_HOST + '/settings/trading-summary', payload)
      .then((response) => response.data)
      .catch(catchCustomError);

  testTradingSummary = async (): Promise<TradingSummaryTestResult> =>
    axios
      .post(DB_HOST + '/settings/trading-summary/test')
      .then((response) => response.data)
      .catch(catchCustomError);

  getScheduledBackupConfig = async (): Promise<ScheduledBackupConfig> =>
    axios
      .get(DB_HOST + '/settings/scheduled-backup')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveScheduledBackupConfig = async (payload: ScheduledBackupConfig): Promise<ScheduledBackupConfig> =>
    axios
      .post(DB_HOST + '/settings/scheduled-backup', payload)
      .then((response) => response.data)
      .catch(catchCustomError);

  runScheduledBackup = async (): Promise<BackupFile> =>
    axios
      .post(DB_HOST + '/settings/scheduled-backup/run')
      .then((response) => response.data)
      .catch(catchCustomError);

  listBackups = async (): Promise<BackupFile[]> =>
    axios
      .get(DB_HOST + '/settings/backups')
      .then((response) => response.data)
      .catch(catchCustomError);

  downloadBackup = async (file: string): Promise<Blob> =>
    axios
      .get(DB_HOST + `/settings/backups/${encodeURIComponent(file)}`, { responseType: 'blob' })
      .then((response) => response.data)
      .catch(catchCustomError);

  getDemoMode = async (): Promise<DemoModeStatus> =>
    axios
      .get(DB_HOST + '/settings/demo-mode')
      .then((response) => response.data)
      .catch(catchCustomError);

  saveDemoMode = async (enabled: boolean): Promise<DemoModeStatus> =>
    axios
      .post(DB_HOST + '/settings/demo-mode', { enabled })
      .then((response) => response.data)
      .catch(catchCustomError);

  resetDemoData = async (): Promise<DemoModeStatus> =>
    axios
      .post(DB_HOST + '/settings/demo-mode/reset')
      .then((response) => response.data)
      .catch(catchCustomError);
}
