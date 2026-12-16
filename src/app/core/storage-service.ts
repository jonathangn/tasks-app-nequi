import { get, set, del, createStore, type UseStore } from 'idb-keyval';

// Contrato de almacenamiento asíncrono.
export interface StorageAdapter {
  read<T>(key: string): Promise<T | undefined>;
  write<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
}

// Opciones de configuración del adaptador.
export interface FallbackAdapterOptions {
  dbName?: string; // Por defecto: `app-keyval-db`
  storeName?: string; // Por defecto: `keyval`
  prefix?: string; // Por defecto: `kv:`
}

// Crea un adaptador para IndexedDB con respaldo en localStorage.
export function createKeyvalAdapter(options: FallbackAdapterOptions = {}): StorageAdapter {
  const { dbName = 'app-keyval-db', storeName = 'keyval', prefix = 'kv:' } = options;

  let customStore: UseStore | undefined;
  let idbUnavailable = typeof indexedDB === 'undefined';

  // Devuelve el store de IndexedDB, bajo demanda.
  const getStore = (): UseStore | undefined => {
    if (idbUnavailable) return undefined;
    if (!customStore) {
      try {
        customStore = createStore(dbName, storeName);
      } catch {
        idbUnavailable = true;
        return undefined;
      }
    }
    return customStore;
  };

  // Construye la clave usada en localStorage.
  const lsKey = (key: string) => `${prefix}${key}`;

  // Accede a localStorage de forma segura.
  const getLocalStorage = (): Storage | undefined => {
    try {
      return typeof localStorage !== 'undefined' ? localStorage : undefined;
    } catch {
      return undefined;
    }
  };

  // Lee y deserializa un valor desde localStorage.
  const readFromLocalStorage = <T>(key: string): T | undefined => {
    const ls = getLocalStorage();
    if (!ls) return undefined;

    try {
      const raw = ls.getItem(lsKey(key));
      if (raw === null) return undefined;
      return JSON.parse(raw) as T;
    } catch {
      return undefined;
    }
  };

  // Serializa y guarda un valor en localStorage.
  const writeToLocalStorage = <T>(key: string, value: T): void => {
    const ls = getLocalStorage();
    if (!ls) return;

    try {
      if (value === undefined) {
        ls.removeItem(lsKey(key));
      } else {
        ls.setItem(lsKey(key), JSON.stringify(value));
      }
    } catch {
      // Ignora errores de capacidad o acceso en localStorage
    }
  };

  // Elimina una clave de localStorage.
  const removeFromLocalStorage = (key: string): void => {
    const ls = getLocalStorage();
    if (!ls) return;

    try {
      ls.removeItem(lsKey(key));
    } catch {
      // Ignora errores de acceso en localStorage
    }
  };

  return {
    // Intenta leer desde IndexedDB; si no está disponible, la clave no existe o falla, lee de localStorage.
    async read<T>(key: string): Promise<T | undefined> {
      const store = getStore();
      if (store) {
        try {
          const value = await get<T>(key, store);
          if (value !== undefined) return value;
        } catch {
          idbUnavailable = true;
        }
      }

      return readFromLocalStorage<T>(key);
    },

    // Intenta escribir en IndexedDB y elimina la copia de esa clave en localStorage; si falla o no está disponible, escribe en localStorage.
    async write<T>(key: string, value: T): Promise<void> {
      const store = getStore();
      if (store) {
        try {
          await set(key, value, store);
          removeFromLocalStorage(key);
          return;
        } catch {
          idbUnavailable = true;
        }
      }

      writeToLocalStorage(key, value);
    },

    // Elimina la clave de IndexedDB y de localStorage.
    async remove(key: string): Promise<void> {
      const store = getStore();
      if (store) {
        try {
          await del(key, store);
        } catch {
          idbUnavailable = true;
        }
      }

      removeFromLocalStorage(key);
    },
  };
}
