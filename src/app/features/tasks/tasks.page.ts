import { ScrollingModule } from '@angular/cdk/scrolling';
import { Component, effect, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActionSheetController } from '@ionic/angular/action-sheet-controller';
import { AlertController } from '@ionic/angular/alert-controller';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonButton } from '@ionic/angular/ion-button';
import { IonChip } from '@ionic/angular/ion-chip';
import { IonContent } from '@ionic/angular/ion-content';
import { IonFooter } from '@ionic/angular/ion-footer';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonIcon } from '@ionic/angular/ion-icon';
import { IonInput } from '@ionic/angular/ion-input';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonRouterLink } from '@ionic/angular/ion-router-link';
import { IonSelect } from '@ionic/angular/ion-select';
import { IonSelectOption } from '@ionic/angular/ion-select-option';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { ModalController } from '@ionic/angular/modal-controller';
import { addIcons } from 'ionicons';
import { flash } from 'ionicons/icons';
import type { Category, CategoryFilter, Task } from '../../core/models';
import { RemoteConfigService } from '../../core/remote-config.service';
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
    IonIcon,
    IonInput,
    IonLabel,
    IonList,
    IonRouterLink,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToolbar,
    RouterLink,
    ScrollingModule,
    TaskItemComponent,
  ],
  templateUrl: './tasks.page.html',
  styleUrl: './tasks.page.scss',
})
export class TasksPage {
  protected readonly store = inject(TaskStore);
  private readonly modalCtrl = inject(ModalController);
  private readonly remoteConfig = inject(RemoteConfigService);
  protected readonly categoriesEnabled = this.remoteConfig.categoriesEnabled;

  constructor() {
    addIcons({ flash });
    effect(() => {
      if (!this.categoriesEnabled()) {
        this.store.categoryFilter.set('all');
      }
    });
  }
  private readonly actionSheetCtrl = inject(ActionSheetController);
  private readonly alertCtrl = inject(AlertController);
  protected readonly title = signal('');

  protected readonly selectedCategoryId = linkedSignal<CategoryFilter, string | null>({
    source: this.store.categoryFilter,
    computation: (filter) => (filter === 'all' || filter === 'none' ? null : filter),
  });

  protected trackById = (_: number, task: Task): string => task.id;

  protected countFor(categoryId: string): number {
    return this.store.counts().byCategory.get(categoryId) ?? 0;
  }

  protected setFilter(filter: CategoryFilter): void {
    this.store.categoryFilter.set(filter);
  }

  protected seedTasks(): void {
    this.store.seedTasks();
  }

  protected setSelectedCategory(value: string | null | undefined): void {
    this.selectedCategoryId.set(value || null);
  }

  protected addTask(): void {
    const title = this.title().trim();
    if (!title) return;
    this.store.addTask(title, this.categoriesEnabled() ? this.selectedCategoryId() : null);
    this.title.set('');
  }

  protected async openTaskActions(task: Task): Promise<void> {
    const buttons = [
      {
        text: 'Renombrar',
        handler: () => this.openRenameAlert(task),
      },
      ...(this.categoriesEnabled()
        ? [
            {
              text: 'Cambiar categoría',
              handler: () => this.openCategoryAlert(task),
            },
          ]
        : []),
      {
        text: 'Eliminar',
        role: 'destructive',
        handler: () => {
          this.store.deleteTask(task.id);
        },
      },
      {
        text: 'Cancelar',
        role: 'cancel',
      },
    ];
    const sheet = await this.actionSheetCtrl.create({
      header: task.title,
      buttons,
    });
    await sheet.present();
  }

  private async openRenameAlert(task: Task): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Renombrar tarea',
      inputs: [{ name: 'title', type: 'text', value: task.title }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          role: 'confirm',
          handler: (data: { title?: string }) => {
            if (!data.title?.trim()) return false;
            this.store.renameTask(task.id, data.title);
            return true;
          },
        },
      ],
    });
    await alert.present();
  }

  private async openCategoryAlert(task: Task): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Cambiar categoría',
      inputs: [
        {
          type: 'radio',
          name: 'category',
          label: 'Sin categoría',
          value: '',
          checked: task.categoryId === null,
        },
        ...this.store.categories().map((category) => ({
          type: 'radio' as const,
          name: 'category',
          label: category.name,
          value: category.id,
          checked: task.categoryId === category.id,
        })),
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          role: 'confirm',
          handler: (value: string | undefined) => {
            this.store.assignCategory(task.id, value || null);
          },
        },
      ],
    });
    await alert.present();
  }

  protected async openCreateCategory(): Promise<void> {
    if (!this.categoriesEnabled()) return;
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
