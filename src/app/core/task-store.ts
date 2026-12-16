import { Inject, Injectable, InjectionToken, signal } from '@angular/core';
import { Subject, debounceTime } from 'rxjs';
import { newId, type Task } from './models';
import { createKeyvalAdapter, type StorageAdapter } from './storage-service';

// Token de inyección para el adaptador.
export const STORAGE_ADAPTER = new InjectionToken<StorageAdapter>('STORAGE_ADAPTER', {
  providedIn: 'root',
  factory: () => createKeyvalAdapter(),
});

// Servicio de tareas.
@Injectable({ providedIn: 'root' })
export class TaskStore {
  // Lista privada de tareas.
  private readonly _tasks = signal<Task[]>([]);
  private readonly storageKey = 'tasks';

  // Signal de solo lectura con las tareas.
  public readonly tasks = this._tasks.asReadonly();

  // Emite cuando hay cambios y programa el guardado con debounce.
  private readonly persist$ = new Subject<void>();

  // Inyecta el adaptador (IndexedDB con respaldo en localStorage) y configura la persistencia.
  constructor(@Inject(STORAGE_ADAPTER) private readonly storage: StorageAdapter) {
    this.persist$.pipe(debounceTime(300)).subscribe(() => {
      void this.storage.write(this.storageKey, this._tasks()).catch((err) => {
        console.error('Error al persistir tareas:', err);
      });
    });
  }

  // Cargar tareas desde almacenamiento y normalizar.
  public async load(): Promise<void> {
    try {
      const data = await this.storage.read<Task[]>(this.storageKey);
      if (data && Array.isArray(data)) {
        this._tasks.set(
          data.map((t) => ({
            ...t,
            createdAt: new Date(t.createdAt),
            updatedAt: new Date(t.updatedAt),
          })),
        );
      }
    } catch (err) {
      console.error('Error al cargar tareas:', err);
      this._tasks.set([]);
    }
  }

  // Agregar tarea.
  public addTask(title: string): void {
    if (!title || typeof title !== 'string') {
      console.warn('Título inválido');
      return;
    }
    const trimmed = title.trim();
    if (!trimmed) {
      console.warn('Título inválido');
      return;
    }
    const now = new Date();
    const newTask: Task = {
      id: newId(),
      title: trimmed,
      done: false,
      createdAt: now,
      updatedAt: now,
    };
    this._tasks.update((tasks) => [...tasks, newTask]);
    this.persist$.next();
  }

  // Alternar estado de completado.
  public toggleTask(id: string): void {
    const task = this._tasks().find((t) => t.id === id);
    if (!task) {
      console.warn(`Tarea con id ${id} no encontrada`);
      return;
    }
    this._tasks.update((tasks) =>
      tasks.map((t) => (t.id === id ? { ...t, done: !t.done, updatedAt: new Date() } : t)),
    );
    this.persist$.next();
  }

  // Eliminar tarea.
  public deleteTask(id: string): void {
    const initialLength = this._tasks().length;
    this._tasks.update((tasks) => tasks.filter((t) => t.id !== id));
    if (this._tasks().length !== initialLength) {
      this.persist$.next();
    } else {
      console.warn(`Tarea con id ${id} no encontrada`);
    }
  }
}
