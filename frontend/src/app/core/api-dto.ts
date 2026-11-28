export interface EntryDto {
  task_id: number;
  title: string;
  planned_minutes: number;
  completed: boolean;
  notes: string;
}

export interface DayDto {
  date: string;
  entries: EntryDto[];
}

export interface EntryUpdateDto {
  planned_minutes?: number;
  completed?: boolean;
  notes?: string;
}

export interface TaskDto {
  id: number;
  title: string;
}

export interface HistoryDayDto {
  date: string;
  total_minutes: number;
  completed_count: number;
  total_count: number;
  entries: EntryDto[];
}

