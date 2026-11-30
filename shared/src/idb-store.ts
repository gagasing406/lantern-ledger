// IndexedDB persistence adapter for one Lantern Ledger app.
// Each app passes a unique `storeName` so both apps coexist in the same origin.

import type { Ledger, Item } from "./domain.js";

const DB_NAME = "lantern-ledger";
const DB_VERSION = 1;

export class IdbStore {
  private storeName: string;
  private db: IDBDatabase | null = null;

  constructor(storeName: string) {
    this.storeName = storeName;
  }

  private async open(): Promise<IDBDatabase> {
    if (this.db) return this.db;
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => { this.db = req.result; resolve(req.result); };
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("ledgers")) db.createObjectStore("ledgers");
      };
    });
  }

  async load(defaultZone: string): Promise<Ledger> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("ledgers", "readonly");
      const store = tx.objectStore("ledgers");
      const req = store.get(this.storeName);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const v = req.result as Ledger | undefined;
        resolve(v && Array.isArray(v.items) ? v : { defaultZone, items: [] });
      };
    });
  }

  async save(ledger: Ledger): Promise<void> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("ledgers", "readwrite");
      const store = tx.objectStore("ledgers");
      const req = store.put(ledger, this.storeName);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve();
    });
  }

  async clear(): Promise<void> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("ledgers", "readwrite");
      const store = tx.objectStore("ledgers");
      const req = store.delete(this.storeName);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve();
    });
  }
}
