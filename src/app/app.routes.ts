import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'projects',
    pathMatch: 'full'
  },
  {
    path: 'projects',
    loadComponent: () => import('./components/project-list/project-list.component').then(m => m.ProjectListComponent),
    title: 'Projects - TaskFlow Pro'
  },
  {
    path: 'projects/:id',
    loadComponent: () => import('./components/project-details/project-details.component').then(m => m.ProjectDetailsComponent),
    title: 'Project Details & Tasks - TaskFlow Pro'
  },
  {
    path: 'tasks',
    loadComponent: () => import('./components/task-list/task-list.component').then(m => m.TaskListComponent),
    title: 'All Tasks - TaskFlow Pro'
  },
  {
    path: '**',
    redirectTo: 'projects'
  }
];
