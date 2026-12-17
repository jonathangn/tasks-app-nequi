import { Injectable, OnDestroy, signal } from '@angular/core';
import { environment } from '../../environments/environment';

export const CATEGORIES_ENABLED_KEY = 'categories_enabled';
const CACHE_KEY = 'remote-config:categories_enabled';
const DEFAULT_CATEGORIES_ENABLED = true;

function readCachedValue(): boolean | undefined {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // Sin acceso a localStorage: se usa el valor por defecto.
  }
  return undefined;
}

function saveCachedValue(value: boolean): void {
  try {
    localStorage.setItem(CACHE_KEY, String(value));
  } catch {
    // Ignora errores de acceso a localStorage.
  }
}

@Injectable({ providedIn: 'root' })
export class RemoteConfigService implements OnDestroy {
  private readonly _categoriesEnabled = signal(readCachedValue() ?? DEFAULT_CATEGORIES_ENABLED);
  public readonly categoriesEnabled = this._categoriesEnabled.asReadonly();

  private started = false;
  private unsubscribeConfigUpdate?: () => void;

  /**
   * Carga Firebase después del primer render. Si falla o no hay red,
   * se mantiene el último valor conocido o el valor por defecto.
   */
  public async initialize(): Promise<void> {
    if (this.started || !this.isFirebaseConfigured()) return;
    this.started = true;

    try {
      const [{ getApps, initializeApp }, remoteConfig] = await Promise.all([
        import('firebase/app'),
        import('firebase/remote-config'),
      ]);

      const app = getApps()[0] ?? initializeApp(environment.firebase);
      const config = remoteConfig.getRemoteConfig(app);
      config.settings = {
        minimumFetchIntervalMillis: 60_000,
        fetchTimeoutMillis: 10_000,
      };
      config.defaultConfig = {
        [CATEGORIES_ENABLED_KEY]: DEFAULT_CATEGORIES_ENABLED,
      };

      this.unsubscribeConfigUpdate = remoteConfig.onConfigUpdate(config, {
        next: async () => {
          try {
            // El SDK ya descargó la config nueva; solo hay que activarla.
            await remoteConfig.activate(config);
            this.applyValue(remoteConfig.getValue(config, CATEGORIES_ENABLED_KEY).asBoolean());
          } catch (err) {
            console.warn('Error al actualizar Remote Config:', err);
          }
        },
        error: (error) => {
          console.warn('Error en la escucha de Remote Config:', error);
        },
        complete: () => {},
      });

      await remoteConfig.fetchAndActivate(config);
      this.applyValue(remoteConfig.getValue(config, CATEGORIES_ENABLED_KEY).asBoolean());
    } catch (err) {
      console.warn('No se pudo cargar Remote Config; se usa el último valor conocido.', err);
    }
  }

  ngOnDestroy(): void {
    this.unsubscribeConfigUpdate?.();
  }

  private applyValue(value: boolean): void {
    this._categoriesEnabled.set(value);
    saveCachedValue(value);
  }

  private isFirebaseConfigured(): boolean {
    const config = environment.firebase;
    return Boolean(config.apiKey && config.projectId && config.appId);
  }
}
