import { Inject, Injectable, InjectionToken, computed, signal } from '@angular/core';
import { Subject, debounceTime } from 'rxjs';
import { newId, type Category, type CategoryFilter, type Id, type Task } from './models';
import { createKeyvalAdapter, type StorageAdapter } from './storage-service';

// Token de inyección para el adaptador.
export const STORAGE_ADAPTER = new InjectionToken<StorageAdapter>('STORAGE_ADAPTER', {
  providedIn: 'root',
  factory: () => createKeyvalAdapter(),
});

type DirtyKey = 'tasks' | 'categories';

// Servicio de tareas.
@Injectable({ providedIn: 'root' })
export class TaskStore {
  // Lista privada de tareas.
  private readonly _tasks = signal<Task[]>([]);
  private readonly storageKey = 'tasks:v1';

  // Lista privada de categorías.
  private readonly _categories = signal<Category[]>([]);
  private readonly categoriesKey = 'categories:v1';

  // Signal de solo lectura con las tareas.
  public readonly tasks = this._tasks.asReadonly();

  // Signal de solo lectura con las categorías.
  public readonly categories = this._categories.asReadonly();

  // Búsqueda de categorías por id.
  public readonly categoryById = computed(() => {
    const map = new Map<Id, Category>();
    for (const category of this._categories()) {
      map.set(category.id, category);
    }
    return map;
  });

  // Filtro activo de tareas.
  public readonly categoryFilter = signal<CategoryFilter>('all');

  // Tareas visibles según el filtro activo.
  public readonly filteredTasks = computed<ReadonlyArray<Task>>(() => {
    const filter = this.categoryFilter();
    const tasks = this._tasks();
    if (filter === 'all') return tasks;
    if (filter === 'none') return tasks.filter((t) => t.categoryId === null);
    return tasks.filter((t) => t.categoryId === filter);
  });

  // Contadores de tareas por categoría y sin categoría.
  public readonly counts = computed(() => {
    const byCategory = new Map<string, number>();
    let uncategorized = 0;
    for (const task of this._tasks()) {
      if (task.categoryId === null) {
        uncategorized++;
      } else {
        byCategory.set(task.categoryId, (byCategory.get(task.categoryId) ?? 0) + 1);
      }
    }
    return { byCategory, uncategorized };
  });

  // Emite cuando hay cambios y programa el guardado con debounce.
  private readonly persist$ = new Subject<void>();
  private readonly dirtyKeys = new Set<DirtyKey>();

  // Inyecta el adaptador (IndexedDB con respaldo en localStorage) y configura la persistencia.
  constructor(@Inject(STORAGE_ADAPTER) private readonly storage: StorageAdapter) {
    this.persist$.pipe(debounceTime(300)).subscribe(() => {
      void this.flush();
    });
  }

  // Cargar tareas y categorías desde almacenamiento y normalizar.
  public async load(): Promise<void> {
    try {
      const data = await this.storage.read<Task[]>(this.storageKey);
      if (data && Array.isArray(data)) {
        this._tasks.set(
          data.map((t) => ({
            ...t,
            categoryId: t.categoryId ?? null,
            createdAt: new Date(t.createdAt),
            updatedAt: new Date(t.updatedAt),
          })),
        );
      }
    } catch (err) {
      console.error('Error al cargar tareas:', err);
      this._tasks.set([]);
    }

    try {
      const data = await this.storage.read<Category[]>(this.categoriesKey);
      if (data && Array.isArray(data)) {
        this._categories.set(
          data.map((c) => ({
            ...c,
            createdAt: new Date(c.createdAt),
          })),
        );
      }
    } catch (err) {
      console.error('Error al cargar categorías:', err);
      this._categories.set([]);
    }
  }

  // Agregar tarea.
  public addTask(title: string, categoryId: Id | null = null): void {
    if (!title || typeof title !== 'string') {
      console.warn('Título inválido');
      return;
    }
    const trimmed = title.trim();
    if (!trimmed) {
      console.warn('Título inválido');
      return;
    }
    const exists = categoryId === null || this._categories().some((c) => c.id === categoryId);
    const resolvedCategoryId = exists ? categoryId : null;
    const now = new Date();
    const newTask: Task = {
      id: newId(),
      title: trimmed,
      done: false,
      categoryId: resolvedCategoryId,
      createdAt: now,
      updatedAt: now,
    };
    this._tasks.update((tasks) => [...tasks, newTask]);
    this.markDirty('tasks');
  }

  // Genera tareas de prueba alternando las categorías existentes.
  public seedTasks(n = 5000): void {
    const categories = this._categories();
    const start = this._tasks().length;
    const now = Date.now();
    const seeded: Task[] = Array.from({ length: n }, (_, index) => ({
      id: newId(),
      title: `Tarea ${start + index + 1}`,
      done: index % 3 === 0,
      categoryId: categories.length ? categories[(start + index) % categories.length].id : null,
      createdAt: new Date(now + index),
      updatedAt: new Date(now + index),
    }));

    this._tasks.update((tasks) => [...tasks, ...seeded]);
    this.markDirty('tasks');
  }

  // Renombrar tarea.
  public renameTask(id: Id, title: string): void {
    const trimmed = title?.trim();
    if (!trimmed) {
      console.warn('Título inválido');
      return;
    }
    const task = this._tasks().find((t) => t.id === id);
    if (!task) {
      console.warn(`Tarea con id ${id} no encontrada`);
      return;
    }
    this._tasks.update((tasks) =>
      tasks.map((t) => (t.id === id ? { ...t, title: trimmed, updatedAt: new Date() } : t)),
    );
    this.markDirty('tasks');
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
    this.markDirty('tasks');
  }

  // Eliminar tarea.
  public deleteTask(id: string): void {
    const initialLength = this._tasks().length;
    this._tasks.update((tasks) => tasks.filter((t) => t.id !== id));
    if (this._tasks().length !== initialLength) {
      this.markDirty('tasks');
    } else {
      console.warn(`Tarea con id ${id} no encontrada`);
    }
  }

  // Agregar categoría y devolverla, o null si no es válida.
  public addCategory(name: string, color: string): Category | null {
    const trimmed = name?.trim();
    if (!trimmed) {
      console.warn('Nombre de categoría inválido');
      return null;
    }
    if (this.categoryNameTaken(trimmed)) {
      console.warn(`La categoría ${trimmed} ya existe`);
      return null;
    }
    const newCategory: Category = {
      id: newId(),
      name: trimmed,
      color,
      createdAt: new Date(),
    };
    this._categories.update((categories) => [...categories, newCategory]);
    this.markDirty('categories');
    return newCategory;
  }

  // Actualizar nombre o color de una categoría.
  public updateCategory(id: Id, changes: Partial<Pick<Category, 'name' | 'color'>>): void {
    const category = this._categories().find((c) => c.id === id);
    if (!category) {
      console.warn(`Categoría con id ${id} no encontrada`);
      return;
    }
    const nextName = changes.name !== undefined ? changes.name.trim() : category.name;
    if (!nextName) {
      console.warn('Nombre de categoría inválido');
      return;
    }
    if (changes.name !== undefined && this.categoryNameTaken(nextName, id)) {
      console.warn(`La categoría ${nextName} ya existe`);
      return;
    }
    const nextColor = changes.color ?? category.color;
    this._categories.update((categories) =>
      categories.map((c) => (c.id === id ? { ...c, name: nextName, color: nextColor } : c)),
    );
    this.markDirty('categories');
  }

  // Eliminar categoría: sus tareas pasan a sin categoría y el filtro vuelve a todas.
  public deleteCategory(id: Id): void {
    const category = this._categories().find((c) => c.id === id);
    if (!category) {
      console.warn(`Categoría con id ${id} no encontrada`);
      return;
    }
    this._categories.update((categories) => categories.filter((c) => c.id !== id));
    this._tasks.update((tasks) =>
      tasks.map((t) => (t.categoryId === id ? { ...t, categoryId: null } : t)),
    );
    if (this.categoryFilter() === id) {
      this.categoryFilter.set('all');
    }
    this.markDirty('tasks', 'categories');
  }

  // Comprueba si un nombre de categoría ya existe, sin distinguir mayúsculas.
  public categoryNameTaken(name: string, excludeId?: Id): boolean {
    const normalized = name.trim().toLowerCase();
    return this._categories().some(
      (c) => c.id !== excludeId && c.name.trim().toLowerCase() === normalized,
    );
  }

  // Asignar una categoría (o quitarla con null) a una tarea.
  public assignCategory(taskId: Id, categoryId: Id | null): void {
    const task = this._tasks().find((t) => t.id === taskId);
    if (!task) {
      console.warn(`Tarea con id ${taskId} no encontrada`);
      return;
    }
    if (categoryId !== null && !this._categories().some((c) => c.id === categoryId)) {
      console.warn(`Categoría con id ${categoryId} no encontrada`);
      return;
    }
    this._tasks.update((tasks) =>
      tasks.map((t) => (t.id === taskId ? { ...t, categoryId, updatedAt: new Date() } : t)),
    );
    this.markDirty('tasks');
  }

  // Marca las claves modificadas y programa su persistencia con debounce.
  private markDirty(...keys: DirtyKey[]): void {
    keys.forEach((key) => this.dirtyKeys.add(key));
    this.persist$.next();
  }

  // Persiste de inmediato lo pendiente (también se usa al pausar la app).
  public async flush(): Promise<void> {
    const keys = [...this.dirtyKeys];
    this.dirtyKeys.clear();

    await Promise.all(
      keys.map(async (key) => {
        try {
          const value = key === 'tasks' ? this._tasks() : this._categories();
          const storageKey = key === 'tasks' ? this.storageKey : this.categoriesKey;
          await this.storage.write(storageKey, value);
        } catch (err) {
          this.dirtyKeys.add(key);
          console.error(`Error al persistir ${key}:`, err);
        }
      }),
    );
  }
}
