import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { TaskItem, TaskItemStatus, CreateTaskItemDto, UpdateTaskItemDto } from '../models/task.model';

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/Tasks`;

  getAllTasks(projectId?: number, status?: TaskItemStatus): Observable<TaskItem[]> {
    let params = new HttpParams();
    if (projectId !== undefined && projectId !== null) {
      params = params.set('projectId', projectId.toString());
    }
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<TaskItem[]>(this.apiUrl, { params });
  }

  getTasksByProject(projectId: number): Observable<TaskItem[]> {
    return this.http.get<TaskItem[]>(`${this.apiUrl}/project/${projectId}`);
  }

  getTasksByStatus(status: TaskItemStatus): Observable<TaskItem[]> {
    return this.http.get<TaskItem[]>(`${this.apiUrl}/status/${status}`);
  }

  getTaskById(id: number): Observable<TaskItem> {
    return this.http.get<TaskItem>(`${this.apiUrl}/${id}`);
  }

  createTask(dto: CreateTaskItemDto): Observable<TaskItem> {
    return this.http.post<TaskItem>(this.apiUrl, dto);
  }

  updateTask(id: number, dto: UpdateTaskItemDto): Observable<TaskItem> {
    return this.http.put<TaskItem>(`${this.apiUrl}/${id}`, dto);
  }

  updateTaskStatus(task: TaskItem, newStatus: TaskItemStatus): Observable<TaskItem> {
    const dto: UpdateTaskItemDto = {
      title: task.title,
      description: task.description,
      status: newStatus,
      dueDate: task.dueDate
    };
    return this.updateTask(task.id, dto);
  }

  deleteTask(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
