import apis from '@/api';
import LocalStorageUtil from './localStorage';

// Set when the user turned phone notifications on in this browser, so the app
// only ever re-subscribes a device the user chose.
const ENABLED_KEY = 'push_device_enabled';

// Push needs https: the app opened by its LAN IP over http can't subscribe.
export const pushSupported = (): boolean =>
  typeof window !== 'undefined' && window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window;

const deviceLabel = (): string => {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'Android phone';
  if (/iPhone|iPad/i.test(ua)) return 'iPhone or iPad';
  if (/Macintosh/i.test(ua)) return 'Mac';
  if (/Windows/i.test(ua)) return 'Windows PC';
  if (/Linux/i.test(ua)) return 'Linux PC';
  return 'Browser';
};

// The server sends its key as base64url; PushManager wants the raw bytes.
const keyBytes = (base64url: string): Uint8Array<ArrayBuffer> => {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

const getRegistration = async (): Promise<ServiceWorkerRegistration> => {
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) throw new Error('The app is still installing — reload the page and try again');
  return registration;
};

// Any old subscription is dropped first: one made with other server keys would make subscribe() fail.
const subscribeAndRegister = async (registration: ServiceWorkerRegistration): Promise<void> => {
  await (await registration.pushManager.getSubscription())?.unsubscribe();
  const { publicKey } = await apis.settings.getPushKey();
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: keyBytes(publicKey),
  });
  await apis.settings.addPushDevice(subscription.toJSON(), deviceLabel());
};

export const enablePushOnThisDevice = async (): Promise<void> => {
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error('Notifications are blocked for this app — allow them in your phone settings');
  }
  await subscribeAndRegister(await getRegistration());
  LocalStorageUtil.setItem(ENABLED_KEY, true);
};

export const disablePushOnThisDevice = async (): Promise<void> => {
  const registration = await navigator.serviceWorker.getRegistration();
  await (await registration?.pushManager.getSubscription())?.unsubscribe();
  LocalStorageUtil.removeItem(ENABLED_KEY);
};

export const thisDeviceEndpoint = async (): Promise<string | null> => {
  if (!pushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription())?.endpoint ?? null;
};

// Browsers occasionally drop a push subscription while keeping the permission.
// On app open, sign this device up again if the user had turned it on here.
export const resyncPush = async (): Promise<void> => {
  if (!pushSupported() || Notification.permission !== 'granted' || !LocalStorageUtil.getItem(ENABLED_KEY)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration || (await registration.pushManager.getSubscription())) return;
  await subscribeAndRegister(registration);
};
