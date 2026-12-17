import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonInput } from '@ionic/angular/ion-input';
import { IonText } from '@ionic/angular/ion-text';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { ModalController } from '@ionic/angular/modal-controller';
import { CATEGORY_COLORS, type Category } from '../../core/models';
import { TaskStore } from '../../core/task-store';

@Component({
  selector: 'app-category-form',
  imports: [IonButton, IonButtons, IonContent, IonHeader, IonInput, IonText, IonTitle, IonToolbar],
  templateUrl: './category-form.component.html',
  styleUrl: './category-form.component.scss',
})
export class CategoryFormComponent implements OnInit {
  private readonly store = inject(TaskStore);
  private readonly modalCtrl = inject(ModalController);

  category: Category | null = null;

  protected readonly colors = CATEGORY_COLORS;
  protected readonly name = signal('');
  protected readonly selectedColor = signal<string>(CATEGORY_COLORS[0]);
  protected readonly formError = signal('');

  protected readonly previewName = computed(() => this.name().trim() || 'Nueva categoría');

  ngOnInit(): void {
    if (this.category) {
      this.name.set(this.category.name);
      this.selectedColor.set(this.category.color);
    }
  }

  protected selectColor(color: string): void {
    this.selectedColor.set(color);
  }

  protected cancel(): void {
    void this.modalCtrl.dismiss(null, 'cancel');
  }

  protected save(): void {
    const name = this.name().trim();
    if (!name) return;

    const category = this.category;
    if (this.store.categoryNameTaken(name, category?.id)) {
      this.formError.set('Ya existe una categoría con ese nombre');
      return;
    }

    if (category) {
      this.store.updateCategory(category.id, { name, color: this.selectedColor() });
      void this.modalCtrl.dismiss({ ...category, name, color: this.selectedColor() }, 'confirm');
      return;
    }

    const created = this.store.addCategory(name, this.selectedColor());
    if (!created) {
      this.formError.set('No se pudo crear la categoría');
      return;
    }
    void this.modalCtrl.dismiss(created, 'confirm');
  }
}
