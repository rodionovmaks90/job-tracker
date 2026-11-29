import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, switchMap } from 'rxjs';

import { BoardApiService } from '../../core/board-api.service';
import { HistoryDay } from '../../core/models';
import { formatMinutes } from '../../core/time';
import { toIsoDate } from '../../core/date';

type HistoryState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; days: HistoryDay[] };

const LOADING: HistoryState = { status: 'loading' };

@Component({
  selector: 'app-history-page',
  imports: [DatePipe],
  templateUrl: './history-page.html',
  styleUrl: './history-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoryPage {
  private readonly api = inject(BoardApiService);

  protected readonly rangeOptions = [7, 14, 30];
  protected readonly range = signal(14);
  private readonly reloadCount = signal(0);

  protected readonly state = toSignal(
    toObservable(
      computed(() => ({ days: this.range(), reload: this.reloadCount() })),
    ).pipe(
      switchMap(({ days }) =>
        this.api.getHistory(days, toIsoDate()).pipe(
          map((rows): HistoryState => ({ status: 'success', days: rows })),
          catchError((err) => {
            console.error('History load failed', err);
            return of<HistoryState>({ status: 'error' });
          }),
          startWith(LOADING),
        ),
      ),
    ),
    { initialValue: LOADING },
  );

  protected readonly status = computed(() => this.state().status);

  private readonly days = computed(() => {
    const s = this.state();
    return s.status === 'success' ? s.days : [];
  });

  protected readonly rows = computed(() =>
    this.days().map((d) => ({
      ...d,
      percent: d.totalCount === 0 ? 0 : Math.round((d.completedCount / d.totalCount) * 100),
      timeLabel: formatMinutes(d.totalMinutes),
      entries: d.entries.map((e) => ({
        ...e,
        timeLabel: formatMinutes(e.plannedMinutes),
      }))
    })),
  );

  protected readonly summary = computed(() => {
    const days = this.days();
    const minutes = days.reduce((sum, d) => sum + d.totalMinutes, 0);
    const done = days.reduce((sum, d) => sum + d.completedCount, 0);
    const total = days.reduce((sum, d) => sum + d.totalCount, 0);
    return {
      activeDays: days.length,
      timeLabel: minutes === 0 ? '0 min' : formatMinutes(minutes),
      percent: total === 0 ? 0 : Math.round((done / total) * 100),
    };
  });

  protected onRangeChange(event: Event): void {
    this.range.set(Number((event.target as HTMLSelectElement).value));
  }

  protected retry(): void {
    this.reloadCount.update((n) => n + 1);
  }
}
