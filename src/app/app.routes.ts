import { Routes } from '@angular/router';
import { categoriesEnabledGuard } from './features/categories/categories-enabled.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'tasks', pathMatch: 'full' },
  {
    path: 'tasks',
    loadComponent: () => import('./features/tasks/tasks.page').then((m) => m.TasksPage),
  },
  {
    path: 'categories',
    canMatch: [categoriesEnabledGuard],
    loadComponent: () =>
      import('./features/categories/categories.page').then((m) => m.CategoriesPage),
  },
];
