import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButtons,
  IonButton,
  IonContent,
  IonFooter,
  IonHeader,
  IonInput,
  IonList,
  IonRouterLink,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { TaskStore } from '../../core/task-store';
import { TaskItemComponent } from './task-item.component';

@Component({
  selector: 'app-tasks-page',
  imports: [
    IonButtons,
    IonButton,
    IonContent,
    IonFooter,
    IonHeader,
    IonInput,
    IonList,
    IonRouterLink,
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
  protected readonly title = signal('');

  protected addTask(): void {
    const title = this.title().trim();
    if (!title) return;
    this.store.addTask(title);
    this.title.set('');
  }
}
