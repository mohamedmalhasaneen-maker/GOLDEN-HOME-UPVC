import { BRAND_LOGO_URL } from '../constants';

const warmedUrls = new Set<string>();
let scheduledWarm = false;

const LEGACY_RUNTIME_CACHES = [
  'goldenhome-app-runtime',
  'goldenhome-images-cache',
  'goldenhome-google-fonts-styles',
  'goldenhome-google-fonts-webfonts',
  'goldenhome-qr-cache',
];

const STATIC_SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/offline.html',
  '/favicon.ico',
  '/favicon-48x48.png',
  '/favicon-96x96.png',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  BRAND_LOGO_URL,
];

function isCacheableAppAsset(urlStr: string, origin: string): boolean {
  try {
    const parsed = new URL(urlStr, origin);
    if (parsed.origin === origin) {
      const path = parsed.pathname;
      if (
        path.startsWith('/api/') ||
        path.endsWith('sw.js') ||
        path.startsWith('/dev-sw.js') ||
        path.startsWith('/workbox-')
      ) {
        return false;
      }
      return true;
    }
    return (
      parsed.hostname === 'fonts.googleapis.com' ||
      parsed.hostname === 'fonts.gstatic.com'
    );
  } catch {
    return false;
  }
}

async function isAlreadyCached(url: string): Promise<boolean> {
  try {
    if (typeof caches === 'undefined') return false;
    const match = await caches.match(url, { ignoreVary: true });
    return Boolean(match);
  } catch {
    return false;
  }
}

async function cleanupLegacyRuntimeCaches(): Promise<void> {
  try {
    if (typeof caches === 'undefined' || !navigator.onLine) return;
    const keys = await caches.keys();
    await Promise.allSettled(
      keys
        .filter((k) => LEGACY_RUNTIME_CACHES.includes(k))
        .map((k) => caches.delete(k))
    );
  } catch {
    // Ignore cache cleanup errors
  }
}

async function runWarmPass(): Promise<void> {
  if (
    typeof window === 'undefined' ||
    typeof navigator === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !navigator.onLine ||
    !navigator.serviceWorker.controller
  ) {
    return;
  }

  const origin = window.location.origin;
  const candidateUrls = new Set<string>(STATIC_SHELL_URLS.map((u) => new URL(u, origin).href));

  document
    .querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"], link[rel="icon"], link[rel="apple-touch-icon"]')
    .forEach((link) => {
      if (link.href && isCacheableAppAsset(link.href, origin)) {
        candidateUrls.add(link.href);
      }
    });

  document.querySelectorAll<HTMLScriptElement>('script[src]').forEach((script) => {
    if (script.src && isCacheableAppAsset(script.src, origin)) {
      candidateUrls.add(script.src);
    }
  });

  if (typeof performance !== 'undefined' && typeof performance.getEntriesByType === 'function') {
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    for (const entry of entries) {
      if (entry.name && isCacheableAppAsset(entry.name, origin)) {
        candidateUrls.add(entry.name);
      }
    }
  }

  const urlsToWarm: string[] = [];
  for (const url of candidateUrls) {
    if (warmedUrls.has(url)) continue;
    if (await isAlreadyCached(url)) {
      warmedUrls.add(url);
      continue;
    }
    urlsToWarm.push(url);
  }

  const BATCH_SIZE = 6;
  for (let i = 0; i < urlsToWarm.length; i += BATCH_SIZE) {
    if (!navigator.onLine) break;
    const batch = urlsToWarm.slice(i, i + BATCH_SIZE);
    await Promise.allSettled(
      batch.map(async (targetUrl) => {
        const isSameOrigin = targetUrl.startsWith(origin);
        try {
          const resp = await fetch(targetUrl, {
            method: 'GET',
            credentials: isSameOrigin ? 'same-origin' : 'omit',
            mode: 'cors',
            cache: 'default',
          });
          if (resp.ok || resp.type === 'opaque') {
            warmedUrls.add(targetUrl);
          }
        } catch {
          // Ignore individual asset failures during opportunistic cache warming
        }
      })
    );
  }

  await cleanupLegacyRuntimeCaches();
}

/**
 * Ensures all scripts, styles, fonts, icons, manifest, and Vite modules loaded on
 * the initial page render are explicitly passed through the active Service Worker
 * so they enter Workbox Cache Storage even if downloaded before SW claimed the client.
 */
export async function warmOfflineRuntimeCache(): Promise<void> {
  if (
    scheduledWarm ||
    typeof window === 'undefined' ||
    typeof navigator === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !navigator.onLine
  ) {
    return;
  }
  scheduledWarm = true;

  const schedulePasses = () => {
    void runWarmPass();
    setTimeout(() => {
      void runWarmPass();
    }, 600);
    setTimeout(() => {
      void runWarmPass();
    }, 1800);
  };

  try {
    await navigator.serviceWorker.ready;
    if (navigator.serviceWorker.controller) {
      schedulePasses();
    } else {
      navigator.serviceWorker.addEventListener('controllerchange', schedulePasses, { once: true });
    }
  } catch {
    // Graceful skip if SW not supported in current context
  }
}
