import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { IonButton } from '@ionic/angular/ion-button';
import { IonInput } from '@ionic/angular/ion-input';
import { ModalController } from '@ionic/angular/modal-controller';
import { provideIonicAngular } from '@ionic/angular/provide';
import type { Category } from '../../core/models';
import { TaskStore } from '../../core/task-store';
import { CategoryFormComponent } from './category-form.component';

describe('CategoryFormComponent', () => {
  let fixture: ComponentFixture<CategoryFormComponent>;
  let component: CategoryFormComponent;
  let modalCtrl: { dismiss: ReturnType<typeof vi.fn> };
  let fakeStore: {
    categoryNameTaken: ReturnType<typeof vi.fn>;
    addCategory: ReturnType<typeof vi.fn>;
    updateCategory: ReturnType<typeof vi.fn>;
  };

  const category: Category = {
    id: 'cat-1',
    name: 'Trabajo',
    color: '#DA0081',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  };

  beforeEach(async () => {
    modalCtrl = { dismiss: vi.fn() };
    fakeStore = {
      categoryNameTaken: vi.fn().mockReturnValue(false),
      addCategory: vi.fn(),
      updateCategory: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [CategoryFormComponent],
      providers: [
        provideIonicAngular({}),
        { provide: TaskStore, useValue: fakeStore },
        { provide: ModalController, useValue: modalCtrl },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoryFormComponent);
    component = fixture.componentInstance;
  });

  function setName(value: string): void {
    const input = fixture.debugElement.query(By.directive(IonInput));
    const inputElement = input.nativeElement as HTMLInputElement;
    inputElement.value = value;
    input.triggerEventHandler('ionInput', {
      target: inputElement,
      detail: { value },
    });
    fixture.detectChanges();
  }

  function clickSave(): void {
    const buttons = fixture.debugElement.queryAll(By.directive(IonButton));
    const saveButton = buttons[buttons.length - 1];
    saveButton.triggerEventHandler('click', { target: saveButton.nativeElement });
  }

  it('crea una categoría con el nombre y color seleccionados', () => {
    fixture.detectChanges();
    const created: Category = { ...category, id: 'cat-new', name: 'Ocio', color: '#027A48' };
    fakeStore.addCategory.mockReturnValue(created);

    setName('Ocio');
    const swatches = fixture.nativeElement.querySelectorAll('.color-swatch');
    swatches[4].click();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.preview-name')?.textContent).toBe(
      'Ocio',
    );

    clickSave();

    expect(fakeStore.addCategory).toHaveBeenCalledWith('Ocio', created.color);
    expect(modalCtrl.dismiss).toHaveBeenCalledWith(created, 'confirm');
  });

  it('edita una categoría existente cargando sus datos', () => {
    component.category = category;
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.preview-name')?.textContent).toBe(
      'Trabajo',
    );

    setName('Trabajo nuevo');
    clickSave();

    expect(fakeStore.updateCategory).toHaveBeenCalledWith('cat-1', {
      name: 'Trabajo nuevo',
      color: category.color,
    });
    expect(modalCtrl.dismiss).toHaveBeenCalledWith(
      { ...category, name: 'Trabajo nuevo' },
      'confirm',
    );
  });

  it('muestra error y no guarda si el nombre ya existe', () => {
    fakeStore.categoryNameTaken.mockReturnValue(true);
    fixture.detectChanges();

    setName('Trabajo');
    clickSave();
    fixture.detectChanges();

    expect(fakeStore.addCategory).not.toHaveBeenCalled();
    expect(modalCtrl.dismiss).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Ya existe una categoría con ese nombre',
    );

    setName('Otro nombre');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain(
      'Ya existe una categoría con ese nombre',
    );
  });
});
