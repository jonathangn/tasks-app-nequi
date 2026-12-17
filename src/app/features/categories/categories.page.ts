import { Component, computed, inject, signal } from '@angular/core';
import { IonAlert } from '@ionic/angular/ion-alert';
import { IonBackButton } from '@ionic/angular/ion-back-button';
import { IonBadge } from '@ionic/angular/ion-badge';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonFab } from '@ionic/angular/ion-fab';
import { IonFabButton } from '@ionic/angular/ion-fab-button';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonIcon } from '@ionic/angular/ion-icon';
import { IonItem } from '@ionic/angular/ion-item';
import { IonItemOption } from '@ionic/angular/ion-item-option';
import { IonItemOptions } from '@ionic/angular/ion-item-options';
import { IonItemSliding } from '@ionic/angular/ion-item-sliding';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { ModalController } from '@ionic/angular/modal-controller';
import { addIcons } from 'ionicons';
import { add } from 'ionicons/icons';
import type { Category } from '../../core/models';
import { TaskStore } from '../../core/task-store';
import { CategoryFormComponent } from './category-form.component';

@Component({
  selector: 'app-categories-page',
  imports: [
    IonAlert,
    IonBackButton,
    IonBadge,
    IonButtons,
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonIcon,
    IonItem,
    IonItemOption,
    IonItemOptions,
    IonItemSliding,
    IonLabel,
    IonList,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: './categories.page.html',
  styleUrl: './categories.page.scss',
})
export class CategoriesPage {
  protected readonly store = inject(TaskStore);
  private readonly modalCtrl = inject(ModalController);

  constructor() {
    addIcons({ add });
  }

  protected readonly pendingDelete = signal<Category | null>(null);

  protected readonly deleteMessage = computed(() => {
    const category = this.pendingDelete();
    if (!category) return '';
    const count = this.store.counts().byCategory.get(category.id) ?? 0;
    const tasksText = count === 1 ? '1 tarea quedará' : `${count} tareas quedarán`;
    return `Se eliminará "${category.name}". ${tasksText} "Sin categoría".`;
  });

  protected readonly deleteButtons = [
    {
      text: 'Cancelar',
      role: 'cancel',
      handler: () => this.pendingDelete.set(null),
    },
    {
      text: 'Eliminar',
      role: 'destructive',
      handler: () => {
        const category = this.pendingDelete();
        if (category) {
          this.store.deleteCategory(category.id);
        }
        this.pendingDelete.set(null);
      },
    },
  ];

  protected countFor(categoryId: string): number {
    return this.store.counts().byCategory.get(categoryId) ?? 0;
  }

  protected async openCreate(): Promise<void> {
    await this.openForm(null);
  }

  protected async openEdit(category: Category): Promise<void> {
    await this.openForm(category);
  }

  protected askDelete(category: Category): void {
    this.pendingDelete.set(category);
  }

  protected cancelDelete(): void {
    this.pendingDelete.set(null);
  }

  private async openForm(category: Category | null): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: CategoryFormComponent,
      componentProps: { category },
      breakpoints: [0, 0.75, 1],
      initialBreakpoint: 0.75,
    });
    await modal.present();
  }
}
