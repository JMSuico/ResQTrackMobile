// Pure navigation guard, URL builder, and mobile responsive WebView scripts for ResQTrackMobile.
// Strictly typed with zero 'any' and universal arrow lambdas (=>).

export interface PortalPreset {
  id: string;
  label: string;
  baseUrl: string;
}

export const PORTAL_PRESETS: readonly PortalPreset[] = [
  { id: 'usb-civilian', label: 'USB Civilian (localhost:1998)', baseUrl: 'http://localhost:1998' },
  { id: 'lan-civilian', label: 'LAN Civilian (:1998)', baseUrl: 'http://192.168.254.131:1998' },
  { id: 'usb-responder', label: 'USB Responder (localhost:1997)', baseUrl: 'http://localhost:1997' },
  { id: 'lan-responder', label: 'LAN Responder (:1997)', baseUrl: 'http://192.168.254.131:1997' }
];

const BLOCKED_AUTH_PATHS = new Set(['/', '/home', '/landing', '/register', '/register.html']);

const AUTHENTICATED_PREFIXES = [
  '/dashboard',
  '/civilian',
  '/responder',
  '/incidents',
  '/responders',
  '/admin'
];

export const normalizeOrigin = (rawUrl: string): string => {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return 'http://192.168.254.131:1998';
  }

  try {
    const parsed = new URL(trimmed.startsWith('http://') || trimmed.startsWith('https://') ? trimmed : `http://${trimmed}`);
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return 'http://192.168.254.131:1998';
  }
};

export const buildSignInUrl = (rawBaseUrl: string): string => `${normalizeOrigin(rawBaseUrl)}/login`;

export const isAllowedMobileWebViewUrl = (targetUrl: string, allowedOrigin: string): boolean => {
  if (!targetUrl) {
    return false;
  }

  if (
    targetUrl.startsWith('about:') ||
    targetUrl.startsWith('data:') ||
    targetUrl.startsWith('blob:')
  ) {
    return true;
  }

  try {
    const parsed = new URL(targetUrl);
    const targetOrigin = `${parsed.protocol}//${parsed.host}`;
    if (targetOrigin.toLowerCase() !== allowedOrigin.toLowerCase()) {
      return false;
    }

    const pathname = parsed.pathname.toLowerCase();
    return !BLOCKED_AUTH_PATHS.has(pathname);
  } catch {
    return false;
  }
};

export const isAuthenticatedPortalRoute = (url: string): boolean => {
  try {
    const pathname = new URL(url).pathname.toLowerCase();
    if (pathname.includes('/login')) {
      return false;
    }
    return AUTHENTICATED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  } catch {
    return false;
  }
};

export const MOBILE_WEBVIEW_INJECTED_JS = `
(function() {
  try {
    var existingMeta = document.querySelector('meta[name="viewport"]');
    if (!existingMeta) {
      existingMeta = document.createElement('meta');
      existingMeta.name = 'viewport';
      document.head.appendChild(existingMeta);
    }
    existingMeta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';

    var styleId = 'resqtrack-mobile-webview-style';
    if (!document.getElementById(styleId)) {
      var style = document.createElement('style');
      style.id = styleId;
      style.textContent = [
        'html, body { max-width: 100vw !important; overflow-x: hidden !important; -webkit-text-size-adjust: 100%; }',
        'a[href="/register"], a[href="/landing"], a[href="/home"], a[href="/"] { display: none !important; }',
        'button[data-nav-register="true"] { display: none !important; }'
      ].join('\\n');
      document.head.appendChild(style);
    }

    var path = (window.location && window.location.pathname || '').toLowerCase();
    if (path === '/' || path === '/home' || path === '/landing' || path === '/register') {
      window.location.replace('/login');
    }

    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'ROUTE_SYNC',
        href: window.location.href,
        pathname: path
      }));
    }
  } catch (_) {}
  true;
})();
`;

export const buildSignOutScript = (loginUrl: string): string => {
  const safeLoginUrl = JSON.stringify(loginUrl);
  return `
(function() {
  try {
    fetch('/api/logout', { method: 'POST', credentials: 'include' }).catch(function() {});
  } catch (_) {}
  try {
    sessionStorage.clear();
    Object.keys(localStorage).forEach(function(k) {
      if (k.indexOf('resqtrack_') === 0) {
        localStorage.removeItem(k);
      }
    });
  } catch (_) {}
  window.location.replace(${safeLoginUrl});
  true;
})();
`;
};
