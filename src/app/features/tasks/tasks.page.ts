import { Component, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButtons,
  IonButton,
  IonChip,
  IonContent,
  IonFooter,
  IonHeader,
  IonInput,
  IonLabel,
  IonList,
  IonRouterLink,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  ModalController,
} from '@ionic/angular';
import type { Category, CategoryFilter } from '../../core/models';
import { TaskStore } from '../../core/task-store';
import { CategoryFormComponent } from '../categories/category-form.component';
import { TaskItemComponent } from './task-item.component';

@Component({
  selector: 'app-tasks-page',
  imports: [
    IonButtons,
    IonButton,
    IonChip,
    IonContent,
    IonFooter,
    IonHeader,
    IonInput,
    IonLabel,
    IonList,
    IonRouterLink,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToolbar,
    RouterLink,
    TaskItemComponent,
  ],
  templateUrl: './tasks.page.html',
  styleUrl: './tasks.page.scss',
})
export class TasksPage {
  protected readonly store = inject(TaskStore);
  private readonly modalCtrl = inject(ModalController);
  protected readonly title = signal('');

  protected readonly selectedCategoryId = linkedSignal<CategoryFilter, string | null>({
    source: this.store.categoryFilter,
    computation: (filter) => (filter === 'all' || filter === 'none' ? null : filter),
  });

  protected countFor(categoryId: string): number {
    return this.store.counts().byCategory.get(categoryId) ?? 0;
  }

  protected setFilter(filter: CategoryFilter): void {
    this.store.categoryFilter.set(filter);
  }

  protected setSelectedCategory(value: string | null | undefined): void {
    this.selectedCategoryId.set(value || null);
  }

  protected addTask(): void {
    const title = this.title().trim();
    if (!title) return;
    this.store.addTask(title, this.selectedCategoryId());
    this.title.set('');
  }

  protected async openCreateCategory(): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: CategoryFormComponent,
      componentProps: { category: null },
      breakpoints: [0, 0.75, 1],
      initialBreakpoint: 0.75,
    });
    const result = modal.onDidDismiss<Category>();
    await modal.present();
    const { data, role } = await result;
    if (role === 'confirm' && data) {
      this.setFilter(data.id);
    }
  }
}
