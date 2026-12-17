import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { RemoteConfigService } from '../../core/remote-config.service';
import { categoriesEnabledGuard } from './categories-enabled.guard';

describe('categoriesEnabledGuard', () => {
  const categoriesEnabled = signal(true);

  beforeEach(() => {
    categoriesEnabled.set(true);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: RemoteConfigService, useValue: { categoriesEnabled } },
      ],
    });
  });

  it('permite la ruta cuando categorías está activo', () => {
    const result = TestBed.runInInjectionContext(() =>
      categoriesEnabledGuard({} as never, [], {} as never),
    );

    expect(result).toBe(true);
  });

  it('redirige a /tasks cuando categorías está apagado', () => {
    categoriesEnabled.set(false);

    const result = TestBed.runInInjectionContext(() =>
      categoriesEnabledGuard({} as never, [], {} as never),
    );

    expect(result).toBeInstanceOf(UrlTree);
    const url = TestBed.runInInjectionContext(() =>
      TestBed.inject(Router).serializeUrl(result as UrlTree),
    );
    expect(url).toBe('/tasks');
  });
});
