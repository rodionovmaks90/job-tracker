import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { Day, Entry, EntryUpdate, HistoryDay } from './models';

@Injectable({ providedIn: 'root' })
export class BoardApiService {
  private readonly http = inject(HttpClient);

  getDay(date: string): Observable<Day> {
    return this.http.get<Day>(`/api/days/${date}`);
  }

  updateEntry(date: string, taskId: number, entryUpdate: EntryUpdate): Observable<Entry> {
    return this.http.put<Entry>(`/api/days/${date}/entries/${taskId}`, entryUpdate);
  }

  getHistory(days = 14): Observable<HistoryDay[]> {
    return this.http.get<HistoryDay[]>('/api/history', { params: { days } });
  }
}
