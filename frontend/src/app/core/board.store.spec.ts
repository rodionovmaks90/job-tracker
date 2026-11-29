import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';

import { BoardApiService } from './board-api.service';
import { BoardStore } from './board.store';
import { Day, Entry, EntryUpdate, Task } from './models';

function makeEntry(taskId: number, overrides: Partial<Entry> = {}): Entry {
  return {
    taskId,
    title: `Task ${taskId}`,
    plannedMinutes: 0,
    completed: false,
    notes: '',
    ...overrides,
  };
}

const DATE = '2026-11-28';
const DAY: Day = { date: DATE, entries: [makeEntry(1), makeEntry(2), makeEntry(3)] };

class FakeApi {
  getDayResult: Observable<Day> = of(DAY);
  getDayCalls: string[] = [];

  updateImpl: (taskId: number, changes: EntryUpdate) => Observable<Entry> = (taskId) =>
    of(makeEntry(taskId));
  updateCalls: { taskId: number; changes: EntryUpdate }[] = [];

  deleteResult: Observable<void> = of(undefined);
  deleteCalls: number[] = [];

  createResult: Observable<Task> = of({ id: 99, title: 'New task' });
  createCalls: string[] = [];

  getDay(date: string): Observable<Day> {
    this.getDayCalls.push(date);
    return this.getDayResult;
  }

  updateEntry(_date: string, taskId: number, changes: EntryUpdate): Observable<Entry> {
    this.updateCalls.push({ taskId, changes });
    return this.updateImpl(taskId, changes);
  }

  deleteTask(taskId: number): Observable<void> {
    this.deleteCalls.push(taskId);
    return this.deleteResult;
  }

  createTask(title: string): Observable<Task> {
    this.createCalls.push(title);
    return this.createResult;
  }
}

describe('BoardStore', () => {
  let api: FakeApi;
  let store: BoardStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: BoardApiService, useClass: FakeApi }],
    });
    api = TestBed.inject(BoardApiService) as unknown as FakeApi;
    store = TestBed.inject(BoardStore);
  });

  const titles = () => store.entries().map((e) => e.title);
  const entry = (taskId: number) => store.entries().find((e) => e.taskId === taskId)!;

  describe('loadDay', () => {
    it('fills the state from the API', () => {
      store.loadDay(DATE);

      expect(store.date()).toBe(DATE);
      expect(store.entries().length).toBe(3);
      expect(store.loading()).toBe(false);
      expect(store.error()).toBeNull();
    });

    it('reports an error when the request fails', () => {
      api.getDayResult = throwError(() => new Error('boom'));

      store.loadDay(DATE);

      expect(store.error()).toBe('Could not load the board.');
      expect(store.loading()).toBe(false);
    });

    it('still works after a failed load', () => {
      api.getDayResult = throwError(() => new Error('boom'));
      store.loadDay(DATE);

      api.getDayResult = of(DAY);
      store.loadDay(DATE);

      expect(store.entries().length).toBe(3);
      expect(store.error()).toBeNull();
    });

    it('ignores a stale response when a newer request was made', () => {
      const first = new Subject<Day>();
      const second = new Subject<Day>();

      api.getDayResult = first;
      store.loadDay('2026-11-27');
      api.getDayResult = second;
      store.loadDay('2026-11-28');

      second.next({ date: '2026-11-28', entries: [makeEntry(2)] });
      first.next({ date: '2026-11-27', entries: [makeEntry(1)] }); // arrives late

      expect(store.date()).toBe('2026-11-28');
      expect(titles()).toEqual(['Task 2']);
    });
  });

  describe('progress', () => {
    it('counts done tasks, total tasks, and planned minutes', () => {
      api.getDayResult = of({
        date: DATE,
        entries: [
          makeEntry(1, { completed: true, plannedMinutes: 60 }),
          makeEntry(2, { plannedMinutes: 30 }),
          makeEntry(3),
        ],
      });

      store.loadDay(DATE);

      expect(store.progress()).toEqual({ done: 1, total: 3, plannedMinutes: 90 });
    });
  });

  describe('updateEntry', () => {
    beforeEach(() => store.loadDay(DATE));

    it('updates the UI before the server answers', () => {
      api.updateImpl = () => new Subject<Entry>(); // never answers

      store.updateEntry(2, { plannedMinutes: 90 });

      expect(entry(2).plannedMinutes).toBe(90);
    });

    it('sends only the changed fields', () => {
      store.updateEntry(2, { completed: true });

      expect(api.updateCalls).toEqual([{ taskId: 2, changes: { completed: true } }]);
    });

    it('rolls back and reports an error when saving fails', () => {
      api.updateImpl = () => throwError(() => new Error('offline'));

      store.updateEntry(2, { plannedMinutes: 90 });

      expect(entry(2).plannedMinutes).toBe(0);
      expect(store.error()).toBe('Could not save your change.');
    });

    it('ignores an unknown task', () => {
      store.updateEntry(404, { completed: true });

      expect(api.updateCalls.length).toBe(0);
    });
  });

  describe('saveNotes', () => {
    beforeEach(() => store.loadDay(DATE));

    it('shows the notes immediately and sends them', () => {
      store.saveNotes(1, 'Graphs');

      expect(entry(1).notes).toBe('Graphs');
      expect(api.updateCalls).toEqual([{ taskId: 1, changes: { notes: 'Graphs' } }]);
    });

    it('keeps the text and reports an error when saving fails', () => {
      api.updateImpl = () => throwError(() => new Error('offline'));

      store.saveNotes(1, 'Do not lose me');

      expect(entry(1).notes).toBe('Do not lose me');
      expect(store.error()).toBe('Could not save your notes.');
    });

    it('cancels an older save of the same task when a newer one starts', () => {
      const cancelled: number[] = [];
      api.updateImpl = (taskId) =>
        new Observable<Entry>(() => () => cancelled.push(taskId)); // never answers

      store.saveNotes(1, 'first');
      store.saveNotes(1, 'second');

      expect(cancelled).toEqual([1]);
    });

    it('does not cancel a save belonging to a different task', () => {
      const cancelled: number[] = [];
      api.updateImpl = (taskId) =>
        new Observable<Entry>(() => () => cancelled.push(taskId));

      store.saveNotes(1, 'for task 1');
      store.saveNotes(2, 'for task 2');

      expect(cancelled).toEqual([]);
    });

    it('keeps saving after a failed save', () => {
      api.updateImpl = () => throwError(() => new Error('offline'));
      store.saveNotes(1, 'fails');

      api.updateImpl = (taskId) => of(makeEntry(taskId));
      store.saveNotes(1, 'works');

      expect(api.updateCalls.length).toBe(2);
    });
  });

  describe('deleteTask', () => {
    beforeEach(() => store.loadDay(DATE));

    it('removes the card immediately and calls the API', () => {
      store.deleteTask(2);

      expect(titles()).toEqual(['Task 1', 'Task 3']);
      expect(api.deleteCalls).toEqual([2]);
    });

    it('puts the card back at the same position when the request fails', () => {
      api.deleteResult = throwError(() => new Error('offline'));

      store.deleteTask(2);

      expect(titles()).toEqual(['Task 1', 'Task 2', 'Task 3']);
      expect(store.error()).toBe('Could not delete the task.');
    });

    it('keeps edits made while the delete was in flight', () => {
      const pending = new Subject<void>();
      api.deleteResult = pending;

      store.deleteTask(2);
      store.updateEntry(1, { plannedMinutes: 60 });
      pending.error(new Error('offline'));

      expect(titles()).toEqual(['Task 1', 'Task 2', 'Task 3']);
      expect(entry(1).plannedMinutes).toBe(60);
    });
  });

  describe('addTask', () => {
    beforeEach(() => store.loadDay(DATE));

    it('creates the task, reloads the board, and reports success', () => {
      api.getDayResult = of({ date: DATE, entries: [...DAY.entries, makeEntry(99)] });
      let ok: boolean | undefined;

      store.addTask('New task').subscribe((result) => (ok = result));

      expect(ok).toBe(true);
      expect(api.createCalls).toEqual(['New task']);
      expect(api.getDayCalls.length).toBe(2);
      expect(store.entries().length).toBe(4);
    });

    it('reports failure, keeps the board, and does not reload', () => {
      api.createResult = throwError(() => new Error('offline'));
      let ok: boolean | undefined;

      store.addTask('New task').subscribe((result) => (ok = result));

      expect(ok).toBe(false);
      expect(store.error()).toBe('Could not add the task.');
      expect(api.getDayCalls.length).toBe(1);
      expect(store.entries().length).toBe(3);
    });
  });

  describe('dismissError', () => {
    it('clears the error', () => {
      api.getDayResult = throwError(() => new Error('boom'));
      store.loadDay(DATE);

      store.dismissError();

      expect(store.error()).toBeNull();
    });
  });
});
