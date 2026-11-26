import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Today · Job Tracker',
    loadComponent: () => import('./board/board-page/board-page').then((m) => m.BoardPage),
  },
  {
    path: 'history',
    title: 'History · Job Tracker',
    loadComponent: () =>
      import('./history/history-page/history-page').then((m) => m.HistoryPage),
  },
  { path: '**', redirectTo: '' },
];
