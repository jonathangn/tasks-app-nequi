import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { IonButton, IonCheckbox, IonInput, provideIonicAngular } from '@ionic/angular';
import type { Task } from '../../core/models';
import { TaskStore } from '../../core/task-store';
import { TaskItemComponent } from './task-item.component';
import { TasksPage } from './tasks.page';

describe('TasksPage', () => {
  let fixture: ComponentFixture<TasksPage>;
  let component: TasksPage;
  let fakeStore: {
    tasks: ReturnType<typeof signal<readonly Task[]>>;
    addTask: ReturnType<typeof vi.fn>;
    toggleTask: ReturnType<typeof vi.fn>;
    deleteTask: ReturnType<typeof vi.fn>;
  };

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
      categoryId: 'Recurrentes',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    },
  ];

  beforeEach(async () => {
    fakeStore = {
      tasks: signal<readonly Task[]>(tasks),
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

    expect(fakeStore.addTask).toHaveBeenCalledWith('Nueva tarea');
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

    expect(fakeStore.addTask).toHaveBeenCalledWith('Con Enter');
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
});
