import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { map, Observable } from "rxjs";
import { Day, Entry, EntryUpdate, HistoryDay, Task } from './models';
import { toDay, toEntry, toEntryUpdateDto, toHistoryDay, toTask } from "./mappers";
import { DayDto, EntryDto, HistoryDayDto, TaskDto } from "./api-dto";

@Injectable({ providedIn: 'root' })
export class BoardApiService {
  private readonly http = inject(HttpClient);

  getDay(date: string): Observable<Day> {
    return this.http.get<DayDto>(`/api/days/${date}`).pipe(map(toDay));
  }

  updateEntry(date: string, taskId: number, changes: EntryUpdate): Observable<Entry> {
    return this.http.put<EntryDto>(`/api/days/${date}/entries/${taskId}`, toEntryUpdateDto(changes)).pipe(map(toEntry));
  }

  getHistory(days: number, before: string): Observable<HistoryDay[]> {
    return this.http
      .get<HistoryDayDto[]>('/api/history', { params: { days, before } })
      .pipe(map((rows) => rows.map(toHistoryDay)));
  }

  createTask(title: string): Observable<Task> {
    return this.http.post<TaskDto>('/api/tasks', { title }).pipe(map(toTask));
  }

  deleteTask(taskId: number): Observable<void> {
    return this.http.delete<void>(`/api/tasks/${taskId}`);
  }
}
