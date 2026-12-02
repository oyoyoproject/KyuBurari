const STORAGE_KEY = 'kyuburari_ors_api_key';

let memoryKeyFallback = '';

export interface StoredKeyState {
  value: string;
  persisted: boolean;
}

function cleanKey(raw: string): string {
  return raw.replace(/^Bearer\s+/i, '').trim();
}

export const keyStore = {
  get(): StoredKeyState {
    try {
      const persisted = localStorage.getItem(STORAGE_KEY);
      if (persisted) return { value: cleanKey(persisted), persisted: true };
    } catch {
      // Ignore storage access errors
    }
    try {
      const sessionVal = sessionStorage.getItem(STORAGE_KEY);
      if (sessionVal) return { value: cleanKey(sessionVal), persisted: false };
    } catch {
      // Ignore
    }
    return { value: cleanKey(memoryKeyFallback), persisted: false };
  },

  set(rawVal: string, persistInLocal = true): string {
    const cleaned = cleanKey(rawVal);
    memoryKeyFallback = cleaned;
    try {
      if (persistInLocal) {
        localStorage.setItem(STORAGE_KEY, cleaned);
        sessionStorage.removeItem(STORAGE_KEY);
      } else {
        sessionStorage.setItem(STORAGE_KEY, cleaned);
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Fallback to in-memory variable if browser blocks web storage
    }
    return cleaned;
  },

  clear(): void {
    memoryKeyFallback = '';
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  },
};
