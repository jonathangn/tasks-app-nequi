import type { StorageAdapter } from './storage-service';
import { TaskStore } from './task-store';

class InMemoryStorage implements StorageAdapter {
  readonly data = new Map<string, unknown>();
  readonly writeSpy = vi.fn();

  async read<T>(key: string): Promise<T | undefined> {
    return this.data.get(key) as T | undefined;
  }

  async write<T>(key: string, value: T): Promise<void> {
    this.writeSpy(key, value);
    this.data.set(key, value);
  }

  async remove(key: string): Promise<void> {
    this.data.delete(key);
  }
}

describe('TaskStore', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('carga tareas y normaliza fechas', async () => {
    const storage = new InMemoryStorage();
    storage.data.set('tasks:v1', [
      {
        id: 'task-1',
        title: 'Tarea',
        done: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      },
    ]);
    const store = new TaskStore(storage);

    await store.load();

    expect(store.tasks()).toHaveLength(1);
    expect(store.tasks()[0].createdAt).toBeInstanceOf(Date);
    expect(store.tasks()[0].updatedAt).toBeInstanceOf(Date);
    expect(store.tasks()[0].categoryId).toBeNull();
  });

  it('agrega una tarea y persiste tras el debounce', async () => {
    vi.useFakeTimers();
    const storage = new InMemoryStorage();
    const store = new TaskStore(storage);

    store.addTask('  Comprar pan  ');

    expect(store.tasks()).toHaveLength(1);
    expect(store.tasks()[0]).toMatchObject({ title: 'Comprar pan', done: false, categoryId: null });
    expect(storage.writeSpy).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(300);

    expect(storage.writeSpy).toHaveBeenCalledTimes(1);
    expect(storage.writeSpy).toHaveBeenCalledWith('tasks:v1', store.tasks());
  });

  it('ignora títulos inválidos', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const storage = new InMemoryStorage();
    const store = new TaskStore(storage);

    store.addTask('   ');

    expect(store.tasks()).toHaveLength(0);
  });

  it('alterna el estado y elimina la tarea persistiendo una sola vez', async () => {
    vi.useFakeTimers();
    const storage = new InMemoryStorage();
    storage.data.set('tasks:v1', [
      {
        id: 'task-1',
        title: 'Tarea',
        done: false,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    ]);
    const store = new TaskStore(storage);
    await store.load();

    store.toggleTask('task-1');
    expect(store.tasks()[0].done).toBe(true);
    expect(store.tasks()[0].updatedAt.getTime()).toBeGreaterThan(
      new Date('2026-01-01T00:00:00.000Z').getTime(),
    );

    store.deleteTask('task-1');
    expect(store.tasks()).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(300);
    expect(storage.writeSpy).toHaveBeenCalledTimes(1);
    expect(storage.writeSpy).toHaveBeenCalledWith('tasks:v1', []);
  });

  it('carga categorías desde categories:v1 normalizando fechas', async () => {
    const storage = new InMemoryStorage();
    storage.data.set('categories:v1', [
      {
        id: 'cat-1',
        name: 'Trabajo',
        color: '#7C3AED',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    const store = new TaskStore(storage);

    await store.load();

    expect(store.categories()).toHaveLength(1);
    expect(store.categories()[0].createdAt).toBeInstanceOf(Date);
  });

  it('crea, valida duplicados, actualiza categorías y persiste solo su clave', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const storage = new InMemoryStorage();
    const store = new TaskStore(storage);

    const created = store.addCategory('Trabajo', '#111111');
    expect(created).toMatchObject({ name: 'Trabajo', color: '#111111' });
    expect(store.categories()[0]).toMatchObject({ name: 'Trabajo', color: '#111111' });
    expect(store.categoryNameTaken(' trabajo ')).toBe(true);

    expect(store.addCategory('trabajo', '#222222')).toBeNull();
    expect(store.categories()).toHaveLength(1);

    const id = store.categories()[0].id;
    store.updateCategory(id, { name: 'Ocio', color: '#333333' });
    expect(store.categories()[0]).toMatchObject({ name: 'Ocio', color: '#333333' });

    await vi.advanceTimersByTimeAsync(300);

    expect(storage.writeSpy).toHaveBeenCalledTimes(1);
    expect(storage.writeSpy).toHaveBeenCalledWith('categories:v1', store.categories());
  });

  it('elimina categoría, limpia tareas, resetea el filtro y persiste ambas claves', async () => {
    vi.useFakeTimers();
    const storage = new InMemoryStorage();
    const store = new TaskStore(storage);
    store.addCategory('Trabajo', '#111111');
    store.addTask('Tarea');
    const categoryId = store.categories()[0].id;
    const taskId = store.tasks()[0].id;

    store.assignCategory(taskId, categoryId);
    store.categoryFilter.set(categoryId);
    expect(store.filteredTasks()).toHaveLength(1);

    store.deleteCategory(categoryId);

    expect(store.categories()).toHaveLength(0);
    expect(store.tasks()[0].categoryId).toBeNull();
    expect(store.categoryFilter()).toBe('all');
    expect(store.filteredTasks()).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(300);

    expect(storage.writeSpy).toHaveBeenCalledTimes(2);
    expect(storage.writeSpy).toHaveBeenCalledWith('tasks:v1', store.tasks());
    expect(storage.writeSpy).toHaveBeenCalledWith('categories:v1', store.categories());
  });

  it('agrega una tarea asignada a una categoría', () => {
    const storage = new InMemoryStorage();
    const store = new TaskStore(storage);
    const category = store.addCategory('Trabajo', '#111111')!;

    store.addTask('Tarea con categoría', category.id);

    expect(store.tasks()[0].categoryId).toBe(category.id);
  });

  it('agrega la tarea sin categoría si la categoría no existe', () => {
    const storage = new InMemoryStorage();
    const store = new TaskStore(storage);

    store.addTask('Tarea huérfana', 'cat-inexistente');

    expect(store.tasks()).toHaveLength(1);
    expect(store.tasks()[0].categoryId).toBeNull();
  });

  it('genera tareas de prueba alternando categorías', () => {
    const storage = new InMemoryStorage();
    const store = new TaskStore(storage);
    const first = store.addCategory('Trabajo', '#111111')!;
    const second = store.addCategory('Ocio', '#222222')!;

    store.seedTasks(3);

    expect(store.tasks().map((task) => task.title)).toEqual(['Tarea 1', 'Tarea 2', 'Tarea 3']);
    expect(store.tasks().map((task) => task.done)).toEqual([true, false, false]);
    expect(store.tasks().map((task) => task.categoryId)).toEqual([first.id, second.id, first.id]);

    store.seedTasks(2);

    expect(store.tasks().map((task) => task.title)).toEqual([
      'Tarea 1',
      'Tarea 2',
      'Tarea 3',
      'Tarea 4',
      'Tarea 5',
    ]);
  });

  it('renombra una tarea', () => {
    const storage = new InMemoryStorage();
    const store = new TaskStore(storage);
    store.addTask('Título viejo');
    const id = store.tasks()[0].id;

    store.renameTask(id, '  Título nuevo  ');

    expect(store.tasks()[0].title).toBe('Título nuevo');
  });

  it('indexa las categorías por id', () => {
    const storage = new InMemoryStorage();
    const store = new TaskStore(storage);
    const category = store.addCategory('Trabajo', '#111111')!;

    expect(store.categoryById().get(category.id)).toEqual(category);
  });

  it('calcula contadores por categoría y sin categoría', () => {
    const storage = new InMemoryStorage();
    const store = new TaskStore(storage);
    const category = store.addCategory('Trabajo', '#111111')!;

    store.addTask('Sin categoría');
    store.addTask('Con categoría 1', category.id);
    store.addTask('Con categoría 2', category.id);

    expect(store.counts().byCategory.get(category.id)).toBe(2);
    expect(store.counts().uncategorized).toBe(1);
  });

  it('filtra tareas por todas, sin categoría o una categoría concreta', () => {
    const storage = new InMemoryStorage();
    const store = new TaskStore(storage);
    store.addCategory('Trabajo', '#111111');
    const categoryId = store.categories()[0].id;
    store.addTask('Con categoría');
    store.addTask('Sin categoría');
    store.assignCategory(store.tasks()[0].id, categoryId);

    expect(store.filteredTasks().map((t) => t.title)).toEqual(['Con categoría', 'Sin categoría']);

    store.categoryFilter.set('none');
    expect(store.filteredTasks().map((t) => t.title)).toEqual(['Sin categoría']);

    store.categoryFilter.set(categoryId);
    expect(store.filteredTasks().map((t) => t.title)).toEqual(['Con categoría']);
  });

  it('mantiene el filtro activo si se elimina otra categoría', () => {
    const storage = new InMemoryStorage();
    const store = new TaskStore(storage);
    store.addCategory('Trabajo', '#111111');
    store.addCategory('Ocio', '#222222');
    const trabajoId = store.categories()[0].id;
    const ocioId = store.categories()[1].id;

    store.categoryFilter.set(trabajoId);
    store.deleteCategory(ocioId);

    expect(store.categoryFilter()).toBe(trabajoId);
  });

  it('reintenta persistir una clave si falla la escritura', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldFail = true;

    class FlakyStorage extends InMemoryStorage {
      override async write<T>(key: string, value: T): Promise<void> {
        if (shouldFail) throw new Error('fallo');
        await super.write(key, value);
      }
    }

    const storage = new FlakyStorage();
    const store = new TaskStore(storage);

    store.addTask('Tarea');
    await vi.advanceTimersByTimeAsync(300);
    expect(storage.writeSpy).not.toHaveBeenCalled();

    shouldFail = false;
    store.addTask('Otra tarea');
    await vi.advanceTimersByTimeAsync(300);

    expect(storage.writeSpy).toHaveBeenCalledTimes(1);
    expect(storage.writeSpy).toHaveBeenCalledWith('tasks:v1', store.tasks());
  });

  it('flush escribe de inmediato sin esperar el debounce', async () => {
    vi.useFakeTimers();
    const storage = new InMemoryStorage();
    const store = new TaskStore(storage);
    store.addTask('Urgente');

    await store.flush();
    expect(storage.writeSpy).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(300);
    expect(storage.writeSpy).toHaveBeenCalledTimes(1);
  });
});
