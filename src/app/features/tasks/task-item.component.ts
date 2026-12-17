import { Component, input, output } from '@angular/core';
import { IonCheckbox } from '@ionic/angular/ion-checkbox';
import { IonItem } from '@ionic/angular/ion-item';
import { IonItemOption } from '@ionic/angular/ion-item-option';
import { IonItemOptions } from '@ionic/angular/ion-item-options';
import { IonItemSliding } from '@ionic/angular/ion-item-sliding';
import { IonLabel } from '@ionic/angular/ion-label';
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
