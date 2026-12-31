import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./hero-3d/hero-3d.component').then((m) => m.Hero3dComponent),
  },
];
