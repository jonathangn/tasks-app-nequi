import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { IonCheckbox } from '@ionic/angular/ion-checkbox';
import { IonItem } from '@ionic/angular/ion-item';
import { IonItemOption } from '@ionic/angular/ion-item-option';
import type { Task } from '../../core/models';
import { TaskItemComponent } from './task-item.component';

describe('TaskItemComponent', () => {
  let fixture: ComponentFixture<TaskItemComponent>;
  let component: TaskItemComponent;

  const task: Task = {
    id: 'task-1',
    title: 'Comprar pan',
    done: false,
    categoryId: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskItemComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskItemComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('task', task);
    fixture.detectChanges();
  });

  it('muestra el título y marca las tareas completadas', () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Comprar pan');
    expect(element.querySelector('ion-label')?.classList.contains('done')).toBe(false);

    fixture.componentRef.setInput('task', { ...task, done: true });
    fixture.detectChanges();

    expect(element.querySelector('ion-label')?.classList.contains('done')).toBe(true);
  });

  it('emite toggled al cambiar el checkbox y deleted al eliminar', () => {
    const toggled = vi.fn();
    const deleted = vi.fn();
    component.toggled.subscribe(toggled);
    component.deleted.subscribe(deleted);

    const checkbox = fixture.debugElement.query(By.directive(IonCheckbox));
    checkbox.triggerEventHandler('ionChange', { target: checkbox.nativeElement });
    const option = fixture.debugElement.query(By.directive(IonItemOption));
    option.triggerEventHandler('click', { target: option.nativeElement });

    expect(toggled).toHaveBeenCalledTimes(1);
    expect(deleted).toHaveBeenCalledTimes(1);
  });

  it('emite selected al pulsar la fila', () => {
    const selected = vi.fn();
    component.selected.subscribe(selected);

    const item = fixture.debugElement.query(By.directive(IonItem));
    item.triggerEventHandler('click', { target: item.nativeElement });

    expect(selected).toHaveBeenCalledTimes(1);
  });

  it('muestra el punto y nombre de la categoría', () => {
    fixture.componentRef.setInput('category', {
      id: 'cat-1',
      name: 'Trabajo',
      color: '#DA0081',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.task-category')?.textContent).toContain('Trabajo');
    expect(element.querySelector('.category-dot')).toBeTruthy();
  });
});
