import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { ActionSheetController } from '@ionic/angular/action-sheet-controller';
import { AlertController } from '@ionic/angular/alert-controller';
import { IonButton } from '@ionic/angular/ion-button';
import { IonCheckbox } from '@ionic/angular/ion-checkbox';
import { IonChip } from '@ionic/angular/ion-chip';
import { IonInput } from '@ionic/angular/ion-input';
import { IonSelect } from '@ionic/angular/ion-select';
import { ModalController } from '@ionic/angular/modal-controller';
import { provideIonicAngular } from '@ionic/angular/provide';
import type { Category, CategoryFilter, Task } from '../../core/models';
import { RemoteConfigService } from '../../core/remote-config.service';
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
  let actionSheetPresent: ReturnType<typeof vi.fn>;
  let actionSheetCtrl: { create: ReturnType<typeof vi.fn> };
  let alertPresent: ReturnType<typeof vi.fn>;
  let alertCtrl: { create: ReturnType<typeof vi.fn> };
  let categoriesEnabled: ReturnType<typeof signal<boolean>>;
  let fakeStore: {
    tasks: ReturnType<typeof signal<readonly Task[]>>;
    categories: ReturnType<typeof signal<readonly Category[]>>;
    filteredTasks: ReturnType<typeof signal<readonly Task[]>>;
    categoryFilter: ReturnType<typeof signal<CategoryFilter>>;
    categoryById: ReturnType<typeof signal<Map<string, Category>>>;
    counts: ReturnType<typeof signal<{ byCategory: Map<string, number>; uncategorized: number }>>;
    addTask: ReturnType<typeof vi.fn>;
    toggleTask: ReturnType<typeof vi.fn>;
    deleteTask: ReturnType<typeof vi.fn>;
    renameTask: ReturnType<typeof vi.fn>;
    assignCategory: ReturnType<typeof vi.fn>;
    seedTasks: ReturnType<typeof vi.fn>;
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
    actionSheetPresent = vi.fn().mockResolvedValue(undefined);
    actionSheetCtrl = {
      create: vi.fn().mockResolvedValue({ present: actionSheetPresent }),
    };
    alertPresent = vi.fn().mockResolvedValue(undefined);
    alertCtrl = {
      create: vi.fn().mockResolvedValue({ present: alertPresent }),
    };
    categoriesEnabled = signal(true);
    fakeStore = {
      tasks: signal<readonly Task[]>(tasks),
      categories: signal<readonly Category[]>(categories),
      filteredTasks: signal<readonly Task[]>(tasks),
      categoryFilter: signal<CategoryFilter>('all'),
      categoryById: signal(new Map<string, Category>([['cat-1', categories[0]]])),
      counts: signal({
        byCategory: new Map<string, number>([['cat-1', 1]]),
        uncategorized: 1,
      }),
      addTask: vi.fn(),
      toggleTask: vi.fn(),
      deleteTask: vi.fn(),
      renameTask: vi.fn(),
      assignCategory: vi.fn(),
      seedTasks: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [TasksPage],
      providers: [
        provideIonicAngular({}),
        provideRouter([]),
        { provide: TaskStore, useValue: fakeStore },
        { provide: RemoteConfigService, useValue: { categoriesEnabled } },
        { provide: ModalController, useValue: modalCtrl },
        { provide: ActionSheetController, useValue: actionSheetCtrl },
        { provide: AlertController, useValue: alertCtrl },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TasksPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const viewport = fixture.debugElement.query(By.directive(CdkVirtualScrollViewport));
    Object.defineProperty(viewport.nativeElement, 'clientHeight', {
      configurable: true,
      value: 600,
    });
    await Promise.resolve();
    viewport.componentInstance.checkViewportSize();
    for (let i = 0; i < 3; i++) {
      await Promise.resolve();
      fixture.detectChanges();
    }
  });

  it('renderiza las tareas del store', () => {
    const items = fixture.debugElement.queryAll(By.directive(TaskItemComponent));
    expect(items).toHaveLength(2);
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Comprar pan');
    expect(element.textContent).toContain('Pagar luz');
    expect(items[1].nativeElement.textContent).toContain('Trabajo');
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

  it('dispara el seed de tareas desde el header', () => {
    const seedButton = fixture.debugElement.queryAll(By.directive(IonButton))[0];

    seedButton.triggerEventHandler('click', { target: seedButton.nativeElement });

    expect(fakeStore.seedTasks).toHaveBeenCalledTimes(1);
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

  it('abre la hoja de acciones al pulsar una tarea', async () => {
    const item = fixture.debugElement.query(By.directive(TaskItemComponent));
    item.triggerEventHandler('selected', null);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(actionSheetCtrl.create).toHaveBeenCalledTimes(1);
    const options = actionSheetCtrl.create.mock.calls[0][0];
    expect(options.header).toBe('Comprar pan');
    expect(options.buttons.map((button: { text?: string }) => button.text)).toEqual([
      'Renombrar',
      'Cambiar categoría',
      'Eliminar',
      'Cancelar',
    ]);
    expect(actionSheetPresent).toHaveBeenCalled();
  });

  it('renombra una tarea desde la hoja de acciones', async () => {
    await (component as any).openTaskActions(tasks[0]);
    const sheetOptions = actionSheetCtrl.create.mock.calls[0][0];

    await sheetOptions.buttons[0].handler();

    const alertOptions = alertCtrl.create.mock.calls[0][0];
    expect(alertOptions.header).toBe('Renombrar tarea');
    expect(alertOptions.inputs).toEqual([{ name: 'title', type: 'text', value: 'Comprar pan' }]);

    expect(alertOptions.buttons[1].handler({ title: '   ' })).toBe(false);
    expect(fakeStore.renameTask).not.toHaveBeenCalled();

    alertOptions.buttons[1].handler({ title: 'Nuevo título' });

    expect(fakeStore.renameTask).toHaveBeenCalledWith('task-1', 'Nuevo título');
  });

  it('cambia la categoría con alerta de radios', async () => {
    await (component as any).openTaskActions(tasks[0]);
    const sheetOptions = actionSheetCtrl.create.mock.calls[0][0];

    await sheetOptions.buttons[1].handler();

    const alertOptions = alertCtrl.create.mock.calls[0][0];
    expect(alertOptions.header).toBe('Cambiar categoría');
    expect(alertOptions.inputs).toEqual([
      {
        type: 'radio',
        name: 'category',
        label: 'Sin categoría',
        value: '',
        checked: true,
      },
      {
        type: 'radio',
        name: 'category',
        label: 'Trabajo',
        value: 'cat-1',
        checked: false,
      },
    ]);

    alertOptions.buttons[1].handler('cat-1');
    expect(fakeStore.assignCategory).toHaveBeenCalledWith('task-1', 'cat-1');

    alertOptions.buttons[1].handler('');
    expect(fakeStore.assignCategory).toHaveBeenLastCalledWith('task-1', null);
  });

  it('elimina la tarea desde la hoja de acciones', async () => {
    await (component as any).openTaskActions(tasks[0]);
    const sheetOptions = actionSheetCtrl.create.mock.calls[0][0];

    sheetOptions.buttons[2].handler();

    expect(fakeStore.deleteTask).toHaveBeenCalledWith('task-1');
  });

  it('oculta categorías y crea tareas sin categoría cuando el flag está apagado', () => {
    fakeStore.categoryFilter.set('cat-1');
    categoriesEnabled.set(false);
    fixture.detectChanges();

    expect(fakeStore.categoryFilter()).toBe('all');
    expect(fixture.debugElement.queryAll(By.directive(IonChip))).toHaveLength(0);
    expect(fixture.debugElement.query(By.directive(IonSelect))).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Categorías');

    const items = fixture.debugElement.queryAll(By.directive(TaskItemComponent));
    expect(items[1].nativeElement.querySelector('.category-dot')).toBeNull();

    (component as any).title.set('Sin categoría forzada');
    (component as any).addTask();
    expect(fakeStore.addTask).toHaveBeenCalledWith('Sin categoría forzada', null);
  });

  it('omite cambiar categoría en la hoja de acciones cuando el flag está apagado', async () => {
    categoriesEnabled.set(false);
    fixture.detectChanges();

    await (component as any).openTaskActions(tasks[0]);

    const options = actionSheetCtrl.create.mock.calls[0][0];
    expect(options.buttons.map((button: { text?: string }) => button.text)).toEqual([
      'Renombrar',
      'Eliminar',
      'Cancelar',
    ]);
  });
});
