import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { map, Observable } from "rxjs";
import { Day, Entry, EntryUpdate, HistoryDay } from './models';
import { toDay, toEntry, toEntryUpdateDto, toHistoryDay } from "./mappers";
import { DayDto, EntryDto, HistoryDayDto } from "./api-dto";

@Injectable({ providedIn: 'root' })
export class BoardApiService {
  private readonly http = inject(HttpClient);

  getDay(date: string): Observable<Day> {
    return this.http.get<DayDto>(`/api/days/${date}`).pipe(map(toDay));
  }

  updateEntry(date: string, taskId: number, changes: EntryUpdate): Observable<Entry> {
    return this.http.put<EntryDto>(`/api/days/${date}/entries/${taskId}`, toEntryUpdateDto(changes)).pipe(map(toEntry));
  }

  getHistory(days = 14): Observable<HistoryDay[]> {
    return this.http
      .get<HistoryDayDto[]>('/api/history', { params: { days } })
      .pipe(map((rows) => rows.map(toHistoryDay)));
  }
}
