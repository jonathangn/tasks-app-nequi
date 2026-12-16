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
    storage.data.set('tasks', [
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
  });

  it('agrega una tarea y persiste tras el debounce', async () => {
    vi.useFakeTimers();
    const storage = new InMemoryStorage();
    const store = new TaskStore(storage);

    store.addTask('  Comprar pan  ');

    expect(store.tasks()).toHaveLength(1);
    expect(store.tasks()[0]).toMatchObject({ title: 'Comprar pan', done: false });
    expect(storage.writeSpy).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(300);

    expect(storage.writeSpy).toHaveBeenCalledTimes(1);
    expect(storage.writeSpy).toHaveBeenCalledWith('tasks', store.tasks());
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
    storage.data.set('tasks', [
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
    expect(storage.writeSpy).toHaveBeenCalledWith('tasks', []);
  });
});
