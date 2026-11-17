export interface Entry {
  task_id: number;
  title: string;
  planned_minutes: number;
  completed: boolean;
  notes: string;
}

export interface Day {
  date: string; // "YYYY-MM-DD"
  entries: Entry[];
}

export interface EntryUpdate {
  planned_minutes?: number;
  completed?: boolean;
  notes?: string;
}

export interface HistoryDay {
  date: string;
  total_minutes: number;
  completed_count: number;
  total_count: number;
}
