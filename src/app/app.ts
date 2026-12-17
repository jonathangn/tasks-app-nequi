import { Component, DestroyRef, inject } from '@angular/core';
import { IonApp } from '@ionic/angular/ion-app';
import { IonRouterOutlet } from '@ionic/angular/ion-router-outlet';
import { TaskStore } from './core/task-store';

@Component({
  imports: [IonApp, IonRouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly store = inject(TaskStore);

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
  }
}
