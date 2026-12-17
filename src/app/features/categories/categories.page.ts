import { Component, computed, inject, signal } from '@angular/core';
import {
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
  ModalController,
} from '@ionic/angular';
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

  protected readonly taskCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const task of this.store.tasks()) {
      if (task.categoryId !== null) {
        counts.set(task.categoryId, (counts.get(task.categoryId) ?? 0) + 1);
      }
    }
    return counts;
  });

  protected readonly pendingDelete = signal<Category | null>(null);

  protected readonly deleteMessage = computed(() => {
    const category = this.pendingDelete();
    if (!category) return '';
    const count = this.taskCounts().get(category.id) ?? 0;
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
    return this.taskCounts().get(categoryId) ?? 0;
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
