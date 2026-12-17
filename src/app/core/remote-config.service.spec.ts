import { environment } from '../../environments/environment';
import { RemoteConfigService } from './remote-config.service';

const firebaseMocks = vi.hoisted(() => ({
  getApps: vi.fn(),
  initializeApp: vi.fn(),
  getRemoteConfig: vi.fn(),
  fetchAndActivate: vi.fn(),
  activate: vi.fn(),
  getValue: vi.fn(),
  onConfigUpdate: vi.fn(),
}));

vi.mock('firebase/app', () => ({
  getApps: firebaseMocks.getApps,
  initializeApp: firebaseMocks.initializeApp,
}));

vi.mock('firebase/remote-config', () => ({
  getRemoteConfig: firebaseMocks.getRemoteConfig,
  fetchAndActivate: firebaseMocks.fetchAndActivate,
  activate: firebaseMocks.activate,
  getValue: firebaseMocks.getValue,
  onConfigUpdate: firebaseMocks.onConfigUpdate,
}));

describe('RemoteConfigService', () => {
  const originalFirebase = { ...environment.firebase };

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    Object.assign(environment.firebase, originalFirebase);
  });

  afterEach(() => {
    localStorage.clear();
    Object.assign(environment.firebase, originalFirebase);
  });

  function configureFirebase(): void {
    Object.assign(environment.firebase, {
      apiKey: 'test-api-key',
      projectId: 'test-project',
      appId: 'test-app',
    });
  }

  it('usa true por defecto si no hay valor cacheado', () => {
    const service = new RemoteConfigService();

    expect(service.categoriesEnabled()).toBe(true);
  });

  it('usa el último valor conocido de la caché', () => {
    localStorage.setItem('remote-config:categories_enabled', 'false');

    const service = new RemoteConfigService();

    expect(service.categoriesEnabled()).toBe(false);
  });

  it('no inicializa Firebase si falta configuración', async () => {
    Object.assign(environment.firebase, { apiKey: '', appId: '' });
    const service = new RemoteConfigService();

    await service.initialize();

    expect(firebaseMocks.getApps).not.toHaveBeenCalled();
  });

  it('carga el valor y aplica cambios en vivo', async () => {
    configureFirebase();
    const remoteConfig = { settings: {}, defaultConfig: {} };
    const unsubscribe = vi.fn();
    let enabled = false;

    firebaseMocks.getApps.mockReturnValue([]);
    firebaseMocks.initializeApp.mockReturnValue({});
    firebaseMocks.getRemoteConfig.mockReturnValue(remoteConfig);
    firebaseMocks.fetchAndActivate.mockResolvedValue(true);
    firebaseMocks.activate.mockResolvedValue(true);
    firebaseMocks.getValue.mockImplementation(() => ({ asBoolean: () => enabled }));
    firebaseMocks.onConfigUpdate.mockReturnValue(unsubscribe);

    const service = new RemoteConfigService();
    await service.initialize();

    expect(service.categoriesEnabled()).toBe(false);
    expect(localStorage.getItem('remote-config:categories_enabled')).toBe('false');

    const observer = firebaseMocks.onConfigUpdate.mock.calls[0][1];
    enabled = true;
    await observer.next();

    expect(firebaseMocks.activate).toHaveBeenCalledWith(remoteConfig);

    expect(service.categoriesEnabled()).toBe(true);
    expect(localStorage.getItem('remote-config:categories_enabled')).toBe('true');

    service.ngOnDestroy();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it('mantiene el último valor conocido si Firebase falla', async () => {
    configureFirebase();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem('remote-config:categories_enabled', 'true');
    firebaseMocks.getApps.mockReturnValue([]);
    firebaseMocks.initializeApp.mockReturnValue({});
    firebaseMocks.getRemoteConfig.mockReturnValue({ settings: {}, defaultConfig: {} });
    firebaseMocks.fetchAndActivate.mockRejectedValue(new Error('sin red'));
    firebaseMocks.onConfigUpdate.mockReturnValue(vi.fn());

    const service = new RemoteConfigService();
    await service.initialize();

    expect(service.categoriesEnabled()).toBe(true);
  });
});
