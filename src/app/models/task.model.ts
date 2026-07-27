export type TaskItemStatus = 'ToDo' | 'InProgress' | 'Done';

export interface TaskItem {
  id: number;
  title: string;
  description: string;
  status: TaskItemStatus;
  dueDate?: string | null;
  projectId: number;
}

export interface CreateTaskItemDto {
  title: string;
  description: string;
  status: TaskItemStatus;
  dueDate?: string | null;
  projectId: number;
}

export interface UpdateTaskItemDto {
  title: string;
  description: string;
  status: TaskItemStatus;
  dueDate?: string | null;
}
