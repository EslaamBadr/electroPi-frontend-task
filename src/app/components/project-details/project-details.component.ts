import { Component, OnInit, inject, signal, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ProjectService } from '../../services/project.service';
import { TaskService } from '../../services/task.service';
import { Project } from '../../models/project.model';
import { TaskItem, TaskItemStatus, CreateTaskItemDto, UpdateTaskItemDto } from '../../models/task.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-project-details',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
  templateUrl: './project-details.component.html',
  styleUrls: ['./project-details.component.scss']
})
export class ProjectDetailsComponent implements OnInit {
  // Input route param via Angular 16+ withComponentInputBinding
  id = input<string>();

  private projectService = inject(ProjectService);
  private taskService = inject(TaskService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  project = signal<Project | null>(null);
  tasks = signal<TaskItem[]>([]);
  isLoading = signal<boolean>(true);
  statusFilter = signal<string>('All'); // 'All' | 'ToDo' | 'InProgress' | 'Done'
  searchQuery = signal<string>('');
  viewMode = signal<'board' | 'list'>('board');
  errorMessage = signal<string | null>(null);

  // Task Modal State
  showTaskModal = signal<boolean>(false);
  isEditingTask = signal<boolean>(false);
  editingTaskId = signal<number | null>(null);
  isSubmittingTask = signal<boolean>(false);

  taskForm: FormGroup = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
    status: ['ToDo' as TaskItemStatus, Validators.required],
    dueDate: ['']
  });

  // Filtered Tasks
  filteredTasks = computed(() => {
    let result = this.tasks();

    const status = this.statusFilter();
    if (status !== 'All') {
      result = result.filter(t => t.status === status);
    }

    const query = this.searchQuery().toLowerCase().trim();
    if (query) {
      result = result.filter(t =>
        t.title.toLowerCase().includes(query) ||
        (t.description && t.description.toLowerCase().includes(query))
      );
    }

    return result;
  });

  // Kanban Columns Computed
  todoTasks = computed(() => this.filteredTasks().filter(t => t.status === 'ToDo'));
  inProgressTasks = computed(() => this.filteredTasks().filter(t => t.status === 'InProgress'));
  doneTasks = computed(() => this.filteredTasks().filter(t => t.status === 'Done'));

  // Metrics Computed
  totalTaskCount = computed(() => this.tasks().length);
  completedCount = computed(() => this.tasks().filter(t => t.status === 'Done').length);
  progressPercentage = computed(() => {
    const total = this.totalTaskCount();
    if (total === 0) return 0;
    return Math.round((this.completedCount() / total) * 100);
  });

  ngOnInit(): void {
    const projectIdStr = this.id();
    if (!projectIdStr) {
      this.router.navigate(['/projects']);
      return;
    }
    const projectId = parseInt(projectIdStr, 10);
    if (isNaN(projectId)) {
      this.router.navigate(['/projects']);
      return;
    }

    this.loadProjectAndTasks(projectId);
  }

  loadProjectAndTasks(projectId: number): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    // Fetch project metadata
    this.projectService.getProjectById(projectId).subscribe({
      next: (proj) => {
        this.project.set(proj);
        // Fetch project tasks using dedicated endpoint GET /api/Tasks/project/{projectId}
        this.taskService.getTasksByProject(projectId).subscribe({
          next: (taskList) => {
            this.tasks.set(taskList);
            this.isLoading.set(false);
          },
          error: (err) => {
            console.error('Error loading tasks:', err);
            this.errorMessage.set('Failed to load tasks for this project.');
            this.isLoading.set(false);
          }
        });
      },
      error: (err) => {
        console.error('Error loading project details:', err);
        this.errorMessage.set('Project not found or server unavailable.');
        this.isLoading.set(false);
      }
    });
  }

  refreshTasks(): void {
    const proj = this.project();
    if (proj) {
      this.taskService.getTasksByProject(proj.id).subscribe({
        next: (list) => this.tasks.set(list),
        error: (err) => console.error('Error refreshing tasks:', err)
      });
    }
  }

  // --- Task Operations ---
  openCreateTaskModal(defaultStatus: TaskItemStatus = 'ToDo'): void {
    this.isEditingTask.set(false);
    this.editingTaskId.set(null);
    this.taskForm.reset({
      title: '',
      description: '',
      status: defaultStatus,
      dueDate: ''
    });
    this.showTaskModal.set(true);
  }

  openEditTaskModal(task: TaskItem): void {
    this.isEditingTask.set(true);
    this.editingTaskId.set(task.id);

    // Format date string for datetime-local or date input
    let formattedDate = '';
    if (task.dueDate) {
      const d = new Date(task.dueDate);
      if (!isNaN(d.getTime())) {
        formattedDate = d.toISOString().substring(0, 10);
      }
    }

    this.taskForm.patchValue({
      title: task.title,
      description: task.description,
      status: task.status,
      dueDate: formattedDate
    });
    this.showTaskModal.set(true);
  }

  closeTaskModal(): void {
    this.showTaskModal.set(false);
    this.taskForm.reset();
  }

  onSubmitTask(): void {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const proj = this.project();
    if (!proj) return;

    this.isSubmittingTask.set(true);
    const formVal = this.taskForm.value;

    let isoDueDate: string | null = null;
    if (formVal.dueDate) {
      isoDueDate = new Date(formVal.dueDate).toISOString();
    }

    if (this.isEditingTask() && this.editingTaskId()) {
      const dto: UpdateTaskItemDto = {
        title: formVal.title,
        description: formVal.description || '',
        status: formVal.status,
        dueDate: isoDueDate
      };

      this.taskService.updateTask(this.editingTaskId()!, dto).subscribe({
        next: () => {
          this.isSubmittingTask.set(false);
          this.closeTaskModal();
          Swal.fire({
            icon: 'success',
            title: 'Task Updated',
            timer: 1500,
            showConfirmButton: false
          });
          this.refreshTasks();
        },
        error: (err) => {
          this.isSubmittingTask.set(false);
          Swal.fire('Error', 'Failed to update task. ' + (err.error?.detail || err.message), 'error');
        }
      });
    } else {
      const dto: CreateTaskItemDto = {
        title: formVal.title,
        description: formVal.description || '',
        status: formVal.status,
        dueDate: isoDueDate,
        projectId: proj.id
      };

      this.taskService.createTask(dto).subscribe({
        next: () => {
          this.isSubmittingTask.set(false);
          this.closeTaskModal();
          Swal.fire({
            icon: 'success',
            title: 'Task Created',
            timer: 1500,
            showConfirmButton: false
          });
          this.refreshTasks();
        },
        error: (err) => {
          this.isSubmittingTask.set(false);
          Swal.fire('Error', 'Failed to create task. ' + (err.error?.detail || err.message), 'error');
        }
      });
    }
  }

  changeTaskStatus(task: TaskItem, newStatus: TaskItemStatus): void {
    if (task.status === newStatus) return;

    this.taskService.updateTaskStatus(task, newStatus).subscribe({
      next: () => {
        // Optimistic UI update
        this.tasks.update(current =>
          current.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
        );
      },
      error: (err) => {
        Swal.fire('Error', 'Failed to update status. ' + (err.error?.detail || err.message), 'error');
        this.refreshTasks();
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
            Swal.fire({
              icon: 'success',
              title: 'Task Deleted',
              timer: 1500,
              showConfirmButton: false
            });
            this.refreshTasks();
          },
          error: (err) => {
            Swal.fire('Error', 'Failed to delete task. ' + (err.error?.detail || err.message), 'error');
          }
        });
      }
    });
  }

  onFilterChange(status: string): void {
    this.statusFilter.set(status);
  }

  onSearchChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
  }

  setViewMode(mode: 'board' | 'list'): void {
    this.viewMode.set(mode);
  }

  isOverdue(dueDate?: string | null): boolean {
    if (!dueDate) return false;
    const due = new Date(dueDate);
    const now = new Date();
    return due < now;
  }
}
