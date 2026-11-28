import { DayDto, EntryDto, EntryUpdateDto, HistoryDayDto, TaskDto } from './api-dto';
import { Day, Entry, EntryUpdate, HistoryDay, Task } from './models';

export function toEntry(dto: EntryDto): Entry {
  return {
    taskId: dto.task_id,
    title: dto.title,
    plannedMinutes: dto.planned_minutes,
    completed: dto.completed,
    notes: dto.notes,
  };
}

export function toDay(dto: DayDto): Day {
  return {
    date: dto.date,
    entries: dto.entries.map(toEntry),
  };
}

export function toEntryUpdateDto(changes: EntryUpdate): EntryUpdateDto {
  const dto: EntryUpdateDto = {};
  if (changes.plannedMinutes !== undefined) dto.planned_minutes = changes.plannedMinutes;
  if (changes.completed !== undefined) dto.completed = changes.completed;
  if (changes.notes !== undefined) dto.notes = changes.notes;
  return dto;
}

export function toTask(dto: TaskDto): Task {
  return { id: dto.id, title: dto.title };
}

export function toHistoryDay(dto: HistoryDayDto): HistoryDay {
  return {
    date: dto.date,
    totalMinutes: dto.total_minutes,
    completedCount: dto.completed_count,
    totalCount: dto.total_count,
    entries: dto.entries.map(toEntry),
  };
}
