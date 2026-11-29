import { Injectable, computed, inject, signal } from '@angular/core';
import {
  BehaviorSubject,
  EMPTY,
  Observable,
  Subject,
  catchError,
  distinctUntilChanged,
  groupBy,
  map,
  mergeMap,
  of,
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

  private readonly loadRequests$ = new Subject<string>();

  // Version 1 using BehaviorSubject to hold and update the state
  private readonly state$ = new BehaviorSubject<BoardState>(initialState);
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

  private readonly notesSaves$ = new Subject<{ date: string; taskId: number; notes: string }>();

  // Version 2 using signals to hold and update the state
  private readonly state = signal<BoardState>(initialState);
  readonly date = computed(() => this.state().date);
  readonly entries = computed(() => this.state().entries);
  readonly loading = computed(() => this.state().loading);
  readonly error = computed(() => this.state().error);

  readonly progress = computed(() => {
    const entries = this.entries();
    return {
      done: entries.filter((e) => e.completed).length,
      total: entries.length,
      plannedMinutes: entries.reduce((sum, e) => sum + e.plannedMinutes, 0),
    };
  });

  constructor() {
    this.loadRequests$
      .pipe(
        tap((date) => this.patch({ date, loading: true, error: null })),
        switchMap((date) =>
          this.api.getDay(date).pipe(
            catchError((err) => {
              this.patch({ loading: false, error: 'Could not load the board.' });
              return EMPTY;
            }),
          ),
        ),
      )
      .subscribe((day) => {
        this.patch({ date: day.date, entries: day.entries, loading: false, error: null });
      });

    this.notesSaves$
    .pipe(
      groupBy((save) => save.taskId),
      mergeMap((lane$) =>
        lane$.pipe(
          switchMap((save) =>
            this.api.updateEntry(save.date, save.taskId, { notes: save.notes }).pipe(
              catchError(() => {
                this.patch({ error: 'Could not save your notes.'});
                return EMPTY;
              }),
            ),
          ),
        ),
      )
    )
    .subscribe();
  }

  // ---- Public actions ----
  loadDay(date: string): void {
    this.loadRequests$.next(date);
  }

  updateEntry(taskId: number, changes: EntryUpdate): void {
    // Version 1 using BehaviorSubject
    // const { date, entries } = this.state$.value;

    // Version 2 using signals
    const { date, entries } = this.state();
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

  saveNotes(taskId: number, notes: string): void {
    const { date, entries } = this.state();
    const previous = entries.find((e) => e.taskId === taskId);
    if (!previous) return;

    this.replaceEntry({ ...previous, notes });
    this.notesSaves$.next({ date, taskId, notes });
  }

  addTask(title: string): Observable<boolean> {
    return this.api.createTask(title).pipe(
      tap(() => {
        const date = this.state().date;
        if (date) this.loadDay(date);
      }),
      map(() => true),
      catchError(() => {
        this.patch({ error: 'Could not add the task.' });
        return of(false);
      }),
    );
  }

  deleteTask(taskId: number): void {
    const entries = this.state().entries;
    const index = entries.findIndex((e) => e.taskId === taskId);
    if (index === -1) return;
    const removed = entries[index];

    // Optimistic: remove the card immediately.
    this.patch({ entries: entries.filter((e) => e.taskId !== taskId) });

    this.api.deleteTask(taskId).subscribe({
      error: () => {
        // Roll back: put the card back where it was.
        const restored = [...this.state().entries];
        restored.splice(Math.min(index, restored.length), 0, removed);
        this.patch({ entries: restored, error: 'Could not delete the task.' });
      },
    });
  }

  dismissError(): void {
    this.patch({ error: null });
  }

  // ---- Private helpers ----
  // Version 1 using BehaviorSubject
  // private patch(partial: Partial<BoardState>): void {
  //   this.state$.next({ ...this.state$.value, ...partial });
  // }

  // Version 2 using signals
  private patch(partial: Partial<BoardState>): void {
    this.state.update((s) => ({ ...s, ...partial }));
  }

  private replaceEntry(entry: Entry): void {
    // Version 1 using BehaviorSubject
    // const entries = this.state$.value.entries.map((e) =>
    //   e.taskId === entry.taskId ? entry : e,
    // );
    // this.patch({ entries });

    // Version 2 using signals
    const entries = this.state().entries.map((e) =>
      e.taskId === entry.taskId ? entry : e,
    );
    this.patch({ entries });
  }
}
