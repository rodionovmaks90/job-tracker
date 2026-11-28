export interface Entry {
  taskId: number;
  title: string;
  plannedMinutes: number;
  completed: boolean;
  notes: string;
}

export interface Day {
  date: string; // "YYYY-MM-DD"
  entries: Entry[];
}

export interface EntryUpdate {
  plannedMinutes?: number;
  completed?: boolean;
  notes?: string;
}

export interface Task {
  id: number;
  title: string;
}

export interface HistoryDay {
  date: string;
  totalMinutes: number;
  completedCount: number;
  totalCount: number;
  entries: Entry[];
}
