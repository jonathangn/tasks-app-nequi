import { Component, inject, signal } from '@angular/core';
import {
  IonButton,
  IonContent,
  IonFooter,
  IonHeader,
  IonInput,
  IonList,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { TaskStore } from '../../core/task-store';
import { TaskItemComponent } from './task-item.component';

@Component({
  selector: 'app-tasks-page',
  imports: [
    IonButton,
    IonContent,
    IonFooter,
    IonHeader,
    IonInput,
    IonList,
    IonTitle,
    IonToolbar,
    TaskItemComponent,
  ],
  templateUrl: './tasks.page.html',
  styleUrl: './tasks.page.scss',
})
export class TasksPage {
  protected readonly store = inject(TaskStore);
  protected readonly title = signal('');

  protected addTask(): void {
    const title = this.title().trim();
    if (!title) return;
    this.store.addTask(title);
    this.title.set('');
  }
}
