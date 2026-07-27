import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ProjectService } from '../../services/project.service';
import { TaskService } from '../../services/task.service';
import { Project, CreateProjectDto, UpdateProjectDto } from '../../models/project.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
  templateUrl: './project-list.component.html',
  styleUrls: ['./project-list.component.scss']
})
export class ProjectListComponent implements OnInit {
  private projectService = inject(ProjectService);
  private taskService = inject(TaskService);
  private fb = inject(FormBuilder);

  projects = signal<Project[]>([]);
  isLoading = signal<boolean>(true);
  searchQuery = signal<string>('');
  errorMessage = signal<string | null>(null);

  // Modal State
  showModal = signal<boolean>(false);
  isEditing = signal<boolean>(false);
  editingProjectId = signal<number | null>(null);
  isSubmitting = signal<boolean>(false);

  projectForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    description: ['']
  });

  filteredProjects = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    if (!query) return this.projects();
    return this.projects().filter(p =>
      p.name.toLowerCase().includes(query) ||
      (p.description && p.description.toLowerCase().includes(query))
    );
  });

  totalProjects = computed(() => this.projects().length);
  totalTasks = computed(() => this.projects().reduce((acc, p) => acc + (p.taskCount || 0), 0));

  ngOnInit(): void {
    this.loadProjects();
  }

  loadProjects(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.projectService.getProjects().subscribe({
      next: (data) => {
        this.projects.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error loading projects:', err);
        this.errorMessage.set('Failed to load projects. Please check if the backend API is running.');
        this.isLoading.set(false);
      }
    });
  }

  openCreateModal(): void {
    this.isEditing.set(false);
    this.editingProjectId.set(null);
    this.projectForm.reset();
    this.showModal.set(true);
  }

  openEditModal(project: Project): void {
    this.isEditing.set(true);
    this.editingProjectId.set(project.id);
    this.projectForm.patchValue({
      name: project.name,
      description: project.description
    });
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.projectForm.reset();
  }

  onSubmitProject(): void {
    if (this.projectForm.invalid) {
      this.projectForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    const formValue = this.projectForm.value;

    if (this.isEditing() && this.editingProjectId()) {
      const dto: UpdateProjectDto = {
        name: formValue.name,
        description: formValue.description || ''
      };

      this.projectService.updateProject(this.editingProjectId()!, dto).subscribe({
        next: (updated) => {
          this.isSubmitting.set(false);
          this.closeModal();
          Swal.fire({
            icon: 'success',
            title: 'Project Updated',
            text: `"${updated.name}" has been successfully updated.`,
            timer: 2000,
            showConfirmButton: false
          });
          this.loadProjects();
        },
        error: (err) => {
          this.isSubmitting.set(false);
          Swal.fire('Error', 'Failed to update project. ' + (err.error?.detail || err.message), 'error');
        }
      });
    } else {
      const dto: CreateProjectDto = {
        name: formValue.name,
        description: formValue.description || ''
      };

      this.projectService.createProject(dto).subscribe({
        next: (created) => {
          this.isSubmitting.set(false);
          this.closeModal();
          Swal.fire({
            icon: 'success',
            title: 'Project Created',
            text: `"${created.name}" has been created successfully.`,
            timer: 2000,
            showConfirmButton: false
          });
          this.loadProjects();
        },
        error: (err) => {
          this.isSubmitting.set(false);
          Swal.fire('Error', 'Failed to create project. ' + (err.error?.detail || err.message), 'error');
        }
      });
    }
  }

  deleteProject(project: Project): void {
    Swal.fire({
      title: `Delete "${project.name}"?`,
      text: 'This will permanently delete this project and all associated tasks!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, delete it!'
    }).then((result) => {
      if (result.isConfirmed) {
        this.projectService.deleteProject(project.id).subscribe({
          next: () => {
            Swal.fire({
              icon: 'success',
              title: 'Deleted!',
              text: 'Project has been deleted.',
              timer: 1800,
              showConfirmButton: false
            });
            this.loadProjects();
          },
          error: (err) => {
            Swal.fire('Error', 'Failed to delete project. ' + (err.error?.detail || err.message), 'error');
          }
        });
      }
    });
  }

  onSearchChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
  }
}
