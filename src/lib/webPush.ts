import {apiRequest} from './api';

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function isIOSDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  const isIPadOS =
    window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return /iphone|ipad|ipod/.test(ua) || isIPadOS;
}

export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as {standalone?: boolean}).standalone === true
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function getCurrentPushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) return null;
  return reg.pushManager.getSubscription();
}

export async function subscribeCurrentBrowserToWebPush(): Promise<PushSubscription> {
  if (!isWebPushSupported()) {
    throw new Error('Браузер не поддерживает Web Push-уведомления');
  }
  if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
    throw new Error('Web Push работает только по HTTPS');
  }

  const permission =
    Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error(
      permission === 'denied'
        ? 'Уведомления заблокированы в настройках браузера'
        : 'Разрешение на уведомления не было выдано',
    );
  }

  let reg = await navigator.serviceWorker.getRegistration();
  if (!reg) {
    reg = await navigator.serviceWorker.register('/sw.js', {scope: '/'});
  }
  await navigator.serviceWorker.ready;

  const {publicKey} = await apiRequest<{publicKey: string}>('/push/vapid-public-key');
  const applicationServerKey = urlBase64ToUint8Array(publicKey);

  let subscription = await reg.pushManager.getSubscription();
  if (subscription) {
    const existingKey = subscription.options?.applicationServerKey;
    if (existingKey) {
      const a = new Uint8Array(existingKey);
      const mismatch =
        a.length !== applicationServerKey.length ||
        a.some((v, idx) => v !== applicationServerKey[idx]);
      if (mismatch) {
        await subscription.unsubscribe().catch(() => {});
        subscription = null;
      }
    }
  }

  if (!subscription) {
    subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    });
  }

  const json = subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    throw new Error('Не удалось получить ключи подписки от браузера');
  }

  await apiRequest<{ok: boolean}>('/push/subscribe', {
    method: 'POST',
    body: JSON.stringify({
      endpoint: json.endpoint,
      keys: {
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
      },
      userAgent: navigator.userAgent,
    }),
  });

  return subscription;
}

export async function unsubscribeCurrentBrowserFromWebPush(): Promise<void> {
  if (!isWebPushSupported()) return;
  const sub = await getCurrentPushSubscription();
  const endpoint = sub?.endpoint;
  if (sub) {
    await sub.unsubscribe().catch(() => {});
  }
  await apiRequest<{ok: boolean}>('/push/subscribe', {
    method: 'DELETE',
    body: JSON.stringify(endpoint ? {endpoint} : {}),
  }).catch(() => {});
}
