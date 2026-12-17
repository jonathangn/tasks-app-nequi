import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import {
  IonButton,
  IonCheckbox,
  IonChip,
  IonInput,
  IonSelect,
  ModalController,
  provideIonicAngular,
} from '@ionic/angular';
import type { Category, CategoryFilter, Task } from '../../core/models';
import { TaskStore } from '../../core/task-store';
import { CategoryFormComponent } from '../categories/category-form.component';
import { TaskItemComponent } from './task-item.component';
import { TasksPage } from './tasks.page';

describe('TasksPage', () => {
  let fixture: ComponentFixture<TasksPage>;
  let component: TasksPage;
  let modalPresent: ReturnType<typeof vi.fn>;
  let modalDidDismiss: ReturnType<typeof vi.fn>;
  let modalCtrl: { create: ReturnType<typeof vi.fn> };
  let fakeStore: {
    tasks: ReturnType<typeof signal<readonly Task[]>>;
    categories: ReturnType<typeof signal<readonly Category[]>>;
    filteredTasks: ReturnType<typeof signal<readonly Task[]>>;
    categoryFilter: ReturnType<typeof signal<CategoryFilter>>;
    counts: ReturnType<typeof signal<{ byCategory: Map<string, number>; uncategorized: number }>>;
    addTask: ReturnType<typeof vi.fn>;
    toggleTask: ReturnType<typeof vi.fn>;
    deleteTask: ReturnType<typeof vi.fn>;
  };

  const categories: Category[] = [
    {
      id: 'cat-1',
      name: 'Trabajo',
      color: '#DA0081',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    },
  ];

  const tasks: Task[] = [
    {
      id: 'task-1',
      title: 'Comprar pan',
      done: false,
      categoryId: null,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    },
    {
      id: 'task-2',
      title: 'Pagar luz',
      done: true,
      categoryId: 'cat-1',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    },
  ];

  beforeEach(async () => {
    modalPresent = vi.fn().mockResolvedValue(undefined);
    modalDidDismiss = vi.fn().mockResolvedValue({ data: null, role: 'cancel' });
    modalCtrl = {
      create: vi.fn().mockResolvedValue({ present: modalPresent, onDidDismiss: modalDidDismiss }),
    };
    fakeStore = {
      tasks: signal<readonly Task[]>(tasks),
      categories: signal<readonly Category[]>(categories),
      filteredTasks: signal<readonly Task[]>(tasks),
      categoryFilter: signal<CategoryFilter>('all'),
      counts: signal({
        byCategory: new Map<string, number>([['cat-1', 1]]),
        uncategorized: 1,
      }),
      addTask: vi.fn(),
      toggleTask: vi.fn(),
      deleteTask: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [TasksPage],
      providers: [
        provideIonicAngular({}),
        provideRouter([]),
        { provide: TaskStore, useValue: fakeStore },
        { provide: ModalController, useValue: modalCtrl },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TasksPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renderiza las tareas del store', () => {
    const items = fixture.debugElement.queryAll(By.directive(TaskItemComponent));
    expect(items).toHaveLength(2);
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Comprar pan');
    expect(element.textContent).toContain('Pagar luz');
  });

  it('agrega una tarea con el botón', () => {
    const input = fixture.debugElement.query(By.directive(IonInput));
    const inputElement = input.nativeElement as HTMLInputElement;
    inputElement.value = '  Nueva tarea  ';
    input.triggerEventHandler('ionInput', {
      target: inputElement,
      detail: { value: '  Nueva tarea  ' },
    });
    fixture.detectChanges();

    const buttons = fixture.debugElement.queryAll(By.directive(IonButton));
    const button = buttons[buttons.length - 1];
    button.triggerEventHandler('click', { target: button.nativeElement });

    expect(fakeStore.addTask).toHaveBeenCalledWith('Nueva tarea', null);
  });

  it('agrega una tarea con Enter', () => {
    const input = fixture.debugElement.query(By.directive(IonInput));
    const inputElement = input.nativeElement as HTMLInputElement;
    inputElement.value = 'Con Enter';
    input.triggerEventHandler('ionInput', {
      target: inputElement,
      detail: { value: 'Con Enter' },
    });
    fixture.detectChanges();

    input.triggerEventHandler('keydown.enter', { target: inputElement });

    expect(fakeStore.addTask).toHaveBeenCalledWith('Con Enter', null);
  });

  it('delega toggle y delete al store desde cada fila', () => {
    const item = fixture.debugElement.query(By.directive(TaskItemComponent));
    const checkbox = item.query(By.directive(IonCheckbox));
    checkbox.triggerEventHandler('ionChange', { target: checkbox.nativeElement });
    const option = item.query(By.css('ion-item-option'));
    option.triggerEventHandler('click', { target: option.nativeElement });

    expect(fakeStore.toggleTask).toHaveBeenCalledWith('task-1');
    expect(fakeStore.deleteTask).toHaveBeenCalledWith('task-1');
  });

  it('muestra el enlace a categorías en el header', () => {
    const buttons = fixture.debugElement.queryAll(By.css('ion-button'));
    const categoriesButton = buttons.find((button) =>
      button.nativeElement.textContent?.includes('Categorías'),
    );

    expect(categoriesButton).toBeTruthy();
    expect(categoriesButton?.nativeElement.href).toContain('/categories');
  });

  it('muestra el riel de chips con contadores y aplica filtros', () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Todas (2)');
    expect(element.textContent).toContain('Trabajo (1)');
    expect(element.textContent).toContain('Sin categoría (1)');
    expect(element.textContent).toContain('+ Nueva');

    const chips = fixture.debugElement.queryAll(By.directive(IonChip));
    const findChip = (text: string) =>
      chips.find((chip) => chip.nativeElement.textContent.includes(text));

    const trabajoChip = findChip('Trabajo');
    trabajoChip?.triggerEventHandler('click', { target: trabajoChip.nativeElement });
    expect(fakeStore.categoryFilter()).toBe('cat-1');

    const sinCategoriaChip = findChip('Sin categoría');
    sinCategoriaChip?.triggerEventHandler('click', {
      target: sinCategoriaChip.nativeElement,
    });
    expect(fakeStore.categoryFilter()).toBe('none');

    const todasChip = findChip('Todas');
    todasChip?.triggerEventHandler('click', { target: todasChip.nativeElement });
    expect(fakeStore.categoryFilter()).toBe('all');
  });

  it('abre el modal de nueva categoría desde el chip', async () => {
    await (component as any).openCreateCategory();

    expect(modalCtrl.create).toHaveBeenCalledWith({
      component: CategoryFormComponent,
      componentProps: { category: null },
      breakpoints: [0, 0.75, 1],
      initialBreakpoint: 0.75,
    });
    expect(modalPresent).toHaveBeenCalled();
  });

  it('selecciona la categoría creada al confirmar el modal', async () => {
    const created: Category = {
      id: 'cat-2',
      name: 'Ocio',
      color: '#027A48',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    modalDidDismiss.mockResolvedValue({ data: created, role: 'confirm' });

    await (component as any).openCreateCategory();

    expect(fakeStore.categoryFilter()).toBe('cat-2');
  });

  it('permite elegir la categoría de la tarea nueva en el footer', () => {
    const select = fixture.debugElement.query(By.directive(IonSelect));
    const selectElement = select.nativeElement as HTMLInputElement;
    selectElement.value = 'cat-1';
    select.triggerEventHandler('ionChange', {
      target: selectElement,
      detail: { value: 'cat-1' },
    });
    fixture.detectChanges();

    const input = fixture.debugElement.query(By.directive(IonInput));
    const inputElement = input.nativeElement as HTMLInputElement;
    inputElement.value = 'Tarea con categoría';
    input.triggerEventHandler('ionInput', {
      target: inputElement,
      detail: { value: 'Tarea con categoría' },
    });
    fixture.detectChanges();

    const buttons = fixture.debugElement.queryAll(By.directive(IonButton));
    const button = buttons[buttons.length - 1];
    button.triggerEventHandler('click', { target: button.nativeElement });

    expect(fakeStore.addTask).toHaveBeenCalledWith('Tarea con categoría', 'cat-1');
  });

  it('hereda la categoría del filtro activo al crear una tarea', () => {
    fakeStore.categoryFilter.set('cat-1');
    fixture.detectChanges();

    const input = fixture.debugElement.query(By.directive(IonInput));
    const inputElement = input.nativeElement as HTMLInputElement;
    inputElement.value = 'Tarea heredada';
    input.triggerEventHandler('ionInput', {
      target: inputElement,
      detail: { value: 'Tarea heredada' },
    });
    fixture.detectChanges();

    const buttons = fixture.debugElement.queryAll(By.directive(IonButton));
    const button = buttons[buttons.length - 1];
    button.triggerEventHandler('click', { target: button.nativeElement });

    expect(fakeStore.addTask).toHaveBeenCalledWith('Tarea heredada', 'cat-1');
  });
});
