import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TaskService } from '../../services/task.service';
import { ProjectService } from '../../services/project.service';
import { TaskItem, TaskItemStatus } from '../../models/task.model';
import { Project } from '../../models/project.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './task-list.component.html',
  styleUrls: ['./task-list.component.scss']
})
export class TaskListComponent implements OnInit {
  private taskService = inject(TaskService);
  private projectService = inject(ProjectService);

  tasks = signal<TaskItem[]>([]);
  projects = signal<Map<number, Project>>(new Map());
  isLoading = signal<boolean>(true);
  selectedStatus = signal<string>('All'); // 'All' | 'ToDo' | 'InProgress' | 'Done'
  searchQuery = signal<string>('');
  errorMessage = signal<string | null>(null);

  filteredTasks = computed(() => {
    let result = this.tasks();

    const query = this.searchQuery().toLowerCase().trim();
    if (query) {
      result = result.filter(t =>
        t.title.toLowerCase().includes(query) ||
        (t.description && t.description.toLowerCase().includes(query))
      );
    }

    return result;
  });

  ngOnInit(): void {
    this.loadProjectsMap();
    this.loadTasks();
  }

  loadProjectsMap(): void {
    this.projectService.getProjects().subscribe({
      next: (list) => {
        const map = new Map<number, Project>();
        list.forEach(p => map.set(p.id, p));
        this.projects.set(map);
      },
      error: (err) => console.error('Error fetching project map:', err)
    });
  }

  loadTasks(statusFilter: string = 'All'): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.selectedStatus.set(statusFilter);

    if (statusFilter === 'All') {
      this.taskService.getAllTasks().subscribe({
        next: (data) => {
          this.tasks.set(data);
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Error loading tasks:', err);
          this.errorMessage.set('Failed to load tasks from server.');
          this.isLoading.set(false);
        }
      });
    } else {
      // Use endpoint GET /api/Tasks/status/{status}
      this.taskService.getTasksByStatus(statusFilter as TaskItemStatus).subscribe({
        next: (data) => {
          this.tasks.set(data);
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Error loading tasks by status:', err);
          this.errorMessage.set('Failed to load tasks for status ' + statusFilter);
          this.isLoading.set(false);
        }
      });
    }
  }

  changeTaskStatus(task: TaskItem, newStatus: TaskItemStatus): void {
    if (task.status === newStatus) return;

    this.taskService.updateTaskStatus(task, newStatus).subscribe({
      next: () => {
        if (this.selectedStatus() !== 'All' && this.selectedStatus() !== newStatus) {
          // Remove task from list if filtering by specific status
          this.tasks.update(current => current.filter(t => t.id !== task.id));
        } else {
          this.tasks.update(current =>
            current.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
          );
        }
      },
      error: (err) => {
        Swal.fire('Error', 'Failed to update task status.', 'error');
      }
    });
  }

  deleteTask(task: TaskItem): void {
    Swal.fire({
      title: `Delete Task "${task.title}"?`,
      text: 'Are you sure you want to delete this task?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, delete'
    }).then((result) => {
      if (result.isConfirmed) {
        this.taskService.deleteTask(task.id).subscribe({
          next: () => {
            this.tasks.update(current => current.filter(t => t.id !== task.id));
            Swal.fire({
              icon: 'success',
              title: 'Deleted',
              timer: 1500,
              showConfirmButton: false
            });
          },
          error: (err) => {
            Swal.fire('Error', 'Failed to delete task.', 'error');
          }
        });
      }
    });
  }

  onSearchChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
  }

  getProjectName(projectId: number): string {
    const p = this.projects().get(projectId);
    return p ? p.name : `Project #${projectId}`;
  }
}
