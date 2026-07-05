const CHANNEL_PREFIX = 'ss-presenter-';

export interface PresenterSyncState {
  activeEventIndex: number;
  eventId: string | null;
  updatedAt: number;
}

function storageKey(slug: string) {
  return `${CHANNEL_PREFIX}${slug}`;
}

function getChannel(slug: string): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  try {
    return new BroadcastChannel(`${CHANNEL_PREFIX}${slug}`);
  } catch {
    return null;
  }
}

export function publishPresenterState(slug: string, activeEventIndex: number, eventId: string | null) {
  const state: PresenterSyncState = { activeEventIndex, eventId, updatedAt: Date.now() };
  try {
    localStorage.setItem(storageKey(slug), JSON.stringify(state));
  } catch {
    /* ignore */
  }
  const ch = getChannel(slug);
  ch?.postMessage(state);
  ch?.close();
}

export function readPresenterState(slug: string): PresenterSyncState | null {
  try {
    const raw = localStorage.getItem(storageKey(slug));
    if (!raw) return null;
    return JSON.parse(raw) as PresenterSyncState;
  } catch {
    return null;
  }
}

export function subscribePresenterState(
  slug: string,
  onChange: (state: PresenterSyncState) => void
): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== storageKey(slug) || !e.newValue) return;
    try {
      onChange(JSON.parse(e.newValue) as PresenterSyncState);
    } catch {
      /* ignore */
    }
  };

  const channel = getChannel(slug);
  const onMessage = (e: MessageEvent) => {
    if (e.data?.updatedAt) onChange(e.data as PresenterSyncState);
  };

  window.addEventListener('storage', onStorage);
  channel?.addEventListener('message', onMessage);

  const initial = readPresenterState(slug);
  if (initial) onChange(initial);

  return () => {
    window.removeEventListener('storage', onStorage);
    channel?.removeEventListener('message', onMessage);
    channel?.close();
  };
}
