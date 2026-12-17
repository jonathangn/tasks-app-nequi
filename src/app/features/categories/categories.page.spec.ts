import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { IonBackButton } from '@ionic/angular/ion-back-button';
import { IonIcon } from '@ionic/angular/ion-icon';
import { IonItemOption } from '@ionic/angular/ion-item-option';
import { IonItemSliding } from '@ionic/angular/ion-item-sliding';
import { ModalController } from '@ionic/angular/modal-controller';
import { provideIonicAngular } from '@ionic/angular/provide';
import type { Category, Task } from '../../core/models';
import { TaskStore } from '../../core/task-store';
import { CategoriesPage } from './categories.page';
import { CategoryFormComponent } from './category-form.component';

describe('CategoriesPage', () => {
  let fixture: ComponentFixture<CategoriesPage>;
  let component: CategoriesPage;
  let modalPresent: ReturnType<typeof vi.fn>;
  let modalCtrl: { create: ReturnType<typeof vi.fn> };
  let fakeStore: {
    tasks: ReturnType<typeof signal<readonly Task[]>>;
    categories: ReturnType<typeof signal<readonly Category[]>>;
    counts: ReturnType<typeof signal<{ byCategory: Map<string, number>; uncategorized: number }>>;
    deleteCategory: ReturnType<typeof vi.fn>;
  };

  const categories: Category[] = [
    {
      id: 'cat-1',
      name: 'Trabajo',
      color: '#DA0081',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    },
    {
      id: 'cat-2',
      name: 'Ocio',
      color: '#027A48',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    },
  ];

  const tasks: Task[] = [
    {
      id: 'task-1',
      title: 'Tarea 1',
      done: false,
      categoryId: 'cat-1',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    },
    {
      id: 'task-2',
      title: 'Tarea 2',
      done: false,
      categoryId: 'cat-1',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    },
  ];

  beforeEach(async () => {
    modalPresent = vi.fn().mockResolvedValue(undefined);
    modalCtrl = { create: vi.fn().mockResolvedValue({ present: modalPresent }) };
    fakeStore = {
      tasks: signal<readonly Task[]>(tasks),
      categories: signal<readonly Category[]>(categories),
      counts: signal({
        byCategory: new Map<string, number>([['cat-1', 2]]),
        uncategorized: 0,
      }),
      deleteCategory: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [CategoriesPage],
      providers: [
        provideIonicAngular({}),
        { provide: TaskStore, useValue: fakeStore },
        { provide: ModalController, useValue: modalCtrl },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoriesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('muestra categorías con punto de color y contador', () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Trabajo');
    expect(element.textContent).toContain('Ocio');

    const badges = element.querySelectorAll('ion-badge');
    expect(badges[0].textContent?.trim()).toBe('2');
    expect(badges[1].textContent?.trim()).toBe('0');
    expect(element.querySelector('.dot')).toBeTruthy();
  });

  it('pide confirmación indicando cuántas tareas quedan sin categoría y elimina', () => {
    const slider = fixture.debugElement.query(By.directive(IonItemSliding));
    const closeSpy = vi.spyOn(slider.componentInstance, 'close');
    const options = fixture.debugElement.queryAll(By.directive(IonItemOption));
    options[1].triggerEventHandler('click', { target: options[1].nativeElement });
    fixture.detectChanges();

    expect(closeSpy).toHaveBeenCalled();
    expect((component as any).deleteMessage()).toBe(
      'Se eliminará "Trabajo". 2 tareas quedarán "Sin categoría".',
    );

    (component as any).deleteButtons[1].handler();
    expect(fakeStore.deleteCategory).toHaveBeenCalledWith('cat-1');
  });

  it('muestra back button y FAB con icono add', () => {
    const back = fixture.debugElement.query(By.directive(IonBackButton));
    const icon = fixture.debugElement.query(By.directive(IonIcon));

    expect((back.componentInstance as any).defaultHref).toBe('/tasks');
    expect(icon.nativeElement.getAttribute('name')).toBe('add');
    expect(fixture.debugElement.query(By.css('ion-fab-button'))).toBeTruthy();
  });

  it('abre el modal de creación con los breakpoints configurados', async () => {
    await (component as any).openCreate();

    expect(modalCtrl.create).toHaveBeenCalledWith({
      component: CategoryFormComponent,
      componentProps: { category: null },
      breakpoints: [0, 0.75, 1],
      initialBreakpoint: 0.75,
    });
    expect(modalPresent).toHaveBeenCalled();
  });

  it('abre el modal de edición con la categoría seleccionada', async () => {
    await (component as any).openEdit(categories[0]);

    expect(modalCtrl.create).toHaveBeenCalledWith({
      component: CategoryFormComponent,
      componentProps: { category: categories[0] },
      breakpoints: [0, 0.75, 1],
      initialBreakpoint: 0.75,
    });
    expect(modalPresent).toHaveBeenCalled();
  });
});
