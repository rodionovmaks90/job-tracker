import { Injectable, inject } from '@angular/core';
import {
  BehaviorSubject,
  EMPTY,
  Subject,
  catchError,
  distinctUntilChanged,
  map,
  shareReplay,
  switchMap,
  tap,
} from 'rxjs';

import { BoardApiService } from './board-api.service';
import { Entry, EntryUpdate } from './models';

interface BoardState {
  date: string;
  entries: Entry[];
  loading: boolean;
  error: string | null;
}

const initialState: BoardState = {
  date: '',
  entries: [],
  loading: false,
  error: null,
};

@Injectable({ providedIn: 'root' })
export class BoardStore {
  private readonly api = inject(BoardApiService);

  private readonly state$ = new BehaviorSubject<BoardState>(initialState);
  private readonly loadRequests$ = new Subject<string>();

  readonly entries$ = this.state$.pipe(
    map((state) => state.entries),
    distinctUntilChanged(),
    shareReplay(1)
  );

  readonly loading$ = this.state$.pipe(
    map((state) => state.loading),
    distinctUntilChanged(),
    shareReplay(1)
  );

  readonly error$ = this.state$.pipe(
    map((state) => state.error),
    distinctUntilChanged(),
    shareReplay(1)
  );

  readonly progress$ = this.entries$.pipe(
    map((entries) => ({
      done: entries.filter((e) => e.completed).length,
      total: entries.length,
      plannedMinutes: entries.reduce((sum, e) => sum + e.plannedMinutes, 0),
    })),
    distinctUntilChanged((a, b) => a.done === b.done && a.total === b.total),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  constructor() {
    this.loadRequests$
      .pipe(
        tap((date) => this.patch({ date, loading: true, error: null })),
        switchMap((date) =>
          this.api.getDay(date).pipe(
            catchError((err) => {
              this.patch({ loading: false, error: err.message });
              return EMPTY;
            }),
          ),
        ),
      )
      .subscribe((day) => {
        this.patch({ date: day.date, entries: day.entries, loading: false, error: null });
      });
  }

  // ---- Public actions ----
  loadDay(date: string): void {
    this.loadRequests$.next(date);
  }

  updateEntry(taskId: number, changes: EntryUpdate): void {
    const { date, entries } = this.state$.value;
    const previous = entries.find((e) => e.taskId === taskId);
    if (!previous) return;

    // 1. Optimistic: change the UI immediately.
    this.replaceEntry({ ...previous, ...changes });

    // 2. Persist. On failure, restore the old entry.
    this.api.updateEntry(date, taskId, changes).subscribe({
      error: () => {
        this.replaceEntry(previous);
        this.patch({ error: 'Could not save your change.' });
      },
    });
  }

  // ---- Private helpers ----
  private patch(partial: Partial<BoardState>): void {
    this.state$.next({ ...this.state$.value, ...partial });
  }

  private replaceEntry(entry: Entry): void {
    const entries = this.state$.value.entries.map((e) =>
      e.taskId === entry.taskId ? entry : e,
    );
    this.patch({ entries });
  }

}
