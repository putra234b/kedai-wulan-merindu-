export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiError('Koneksi ke server terputus. Periksa jaringan Anda lalu coba kembali.', 0);
  }

  let data: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const serverMsg =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Permintaan gagal (${response.status}).`;
    throw new ApiError(serverMsg, response.status);
  }

  emitLocalSync(url, options.method);
  return data as T;
}

const LOCAL_SYNC_EVENT = 'kwm:sync';

function emitLocalSync(url: string, method?: string): void {
  if (typeof window === 'undefined') return;
  const upper = (method || 'GET').toUpperCase();
  if (upper === 'GET' || upper === 'HEAD' || upper === 'OPTIONS') return;
  const topics = new Set<string>();
  if (
    url.startsWith('/api/admin/initialize') ||
    url.startsWith('/api/admin/settings') ||
    url.startsWith('/api/admin/categories') ||
    url.startsWith('/api/admin/menu-items') ||
    url.startsWith('/api/admin/tables') ||
    url.startsWith('/api/admin/gallery') ||
    url.startsWith('/api/auth/setup')
  ) {
    topics.add('catalog');
  }
  if (url.includes('/stock')) topics.add('stock_logs');
  if (url.startsWith('/api/public/orders') || url.startsWith('/api/staff/orders')) {
    topics.add('orders');
    topics.add('order_status');
  }
  if (url.includes('/pay')) topics.add('transactions');
  if (url.startsWith('/api/admin/staff')) topics.add('staff');
  for (const topic of topics) {
    window.dispatchEvent(new CustomEvent(LOCAL_SYNC_EVENT, { detail: { topic } }));
  }
}

export function getErrorMessage(err: unknown, fallback = 'Terjadi kesalahan. Silakan coba kembali.'): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function subscribeEvents(
  url: string,
  onTopic: (topic: string) => void,
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  let closed = false;
  let source: EventSource | null = null;
  let retryTimer: number | null = null;

  const onLocalSync = (evt: Event) => {
    const detail = (evt as CustomEvent<{ topic?: string }>).detail;
    if (detail?.topic) onTopic(detail.topic);
  };
  window.addEventListener(LOCAL_SYNC_EVENT, onLocalSync);

  const connect = () => {
    if (closed || typeof EventSource === 'undefined') return;
    source = new EventSource(url, { withCredentials: true });
    source.addEventListener('update', (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent<string>).data) as { topic?: string };
        if (parsed.topic) onTopic(parsed.topic);
      } catch {
        // Ignore malformed event payloads.
      }
    });
    source.onerror = () => {
      source?.close();
      source = null;
      if (!closed) {
        retryTimer = window.setTimeout(connect, 4000);
      }
    };
  };

  connect();

  return () => {
    closed = true;
    window.removeEventListener(LOCAL_SYNC_EVENT, onLocalSync);
    if (retryTimer !== null) window.clearTimeout(retryTimer);
    source?.close();
    source = null;
  };
}
