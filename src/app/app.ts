import { Component, DestroyRef, afterNextRender, effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonApp } from '@ionic/angular/ion-app';
import { IonRouterOutlet } from '@ionic/angular/ion-router-outlet';
import { RemoteConfigService } from './core/remote-config.service';
import { TaskStore } from './core/task-store';

@Component({
  imports: [IonApp, IonRouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly store = inject(TaskStore);
  private readonly remoteConfig = inject(RemoteConfigService);
  private readonly router = inject(Router);

  constructor() {
    // Escribe los cambios pendientes antes de que el sistema suspenda la app.
    // `pause` es el evento de Cordova, `visibilitychange` cubre el navegador.
    const flush = () => void this.store.flush();
    const onVisibility = () => document.visibilityState === 'hidden' && flush();

    document.addEventListener('pause', flush, false);
    document.addEventListener('visibilitychange', onVisibility);

    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('pause', flush, false);
      document.removeEventListener('visibilitychange', onVisibility);
    });

    // Remote Config se carga tras pintar la primera pantalla para no bloquear el arranque.
    afterNextRender(() => {
      void this.remoteConfig.initialize();
    });

    effect(() => {
      if (!this.remoteConfig.categoriesEnabled() && this.router.url.startsWith('/categories')) {
        void this.router.navigateByUrl('/tasks');
      }
    });
  }
}
