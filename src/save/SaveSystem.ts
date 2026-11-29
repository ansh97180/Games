import type { GameSnapshot } from '../core/GameState';

const DB_NAME = 'saras-open-world';
const STORE_NAME = 'saves';
const SLOT = 'primary';

/** Versioned IndexedDB save adapter, with localStorage fallback for restricted browsers. */
export class SaveSystem {
  async load(): Promise<GameSnapshot | null> {
    try {
      const db = await this.openDatabase();
      return await new Promise((resolve, reject) => {
        const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(SLOT);
        request.onsuccess = () => resolve(this.migrate(request.result ?? null));
        request.onerror = () => reject(request.error);
      });
    } catch {
      try {
        const raw = localStorage.getItem('saras-save-v1');
        return this.migrate(raw ? JSON.parse(raw) : null);
      } catch {
        return null;
      }
    }
  }

  async save(snapshot: GameSnapshot): Promise<void> {
    try {
      const db = await this.openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({ ...snapshot, savedAt: Date.now() }, SLOT);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } catch {
      localStorage.setItem('saras-save-v1', JSON.stringify(snapshot));
    }
  }

  private openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB unavailable'));
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  private migrate(value: unknown): GameSnapshot | null {
    if (!value || typeof value !== 'object') return null;
    const data = value as Partial<GameSnapshot>;
    if (data.version !== 1 || !data.player || typeof data.totalGameSeconds !== 'number') return null;
    if (!['clear', 'cloudy', 'rain', 'fog'].includes(String(data.weather))) return null;
    if (![data.player.x, data.player.z, data.player.yaw, data.player.pitch].every((number) => typeof number === 'number' && Number.isFinite(number))) return null;
    if (!Number.isFinite(data.totalGameSeconds) || data.totalGameSeconds < 0) return null;
    if (typeof data.tick !== 'number' || !Number.isFinite(data.tick) || data.tick < 0) return null;
    return data as GameSnapshot;
  }
}
