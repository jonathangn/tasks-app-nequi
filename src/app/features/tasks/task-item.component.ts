import { Component, input, output } from '@angular/core';
import {
  IonCheckbox,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
} from '@ionic/angular';
import type { Category, Task } from '../../core/models';

@Component({
  selector: 'app-task-item',
  imports: [IonCheckbox, IonItem, IonItemOption, IonItemOptions, IonItemSliding, IonLabel],
  templateUrl: './task-item.component.html',
  styleUrl: './task-item.component.scss',
})
export class TaskItemComponent {
  readonly task = input.required<Task>();
  readonly category = input<Category | undefined>();
  readonly toggled = output<void>();
  readonly deleted = output<void>();
  readonly selected = output<void>();
}
