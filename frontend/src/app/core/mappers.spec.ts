import { DayDto, EntryDto, HistoryDayDto } from './api-dto';
import { toDay, toEntry, toEntryUpdateDto, toHistoryDay, toTask } from './mappers';

const entryDto: EntryDto = {
  task_id: 7,
  title: 'Algorithms',
  planned_minutes: 90,
  completed: true,
  notes: 'Graphs',
};

const entry = {
  taskId: 7,
  title: 'Algorithms',
  plannedMinutes: 90,
  completed: true,
  notes: 'Graphs',
};

describe('mappers', () => {
  it('maps an entry from snake_case to camelCase', () => {
    expect(toEntry(entryDto)).toEqual(entry);
  });

  it('maps a day with all its entries', () => {
    const dto: DayDto = { date: '2026-11-14', entries: [entryDto, entryDto] };

    expect(toDay(dto)).toEqual({ date: '2026-11-14', entries: [entry, entry] });
  });

  it('maps a history day including its entries', () => {
    const dto: HistoryDayDto = {
      date: '2026-11-13',
      total_minutes: 90,
      completed_count: 1,
      total_count: 1,
      entries: [entryDto],
    };

    expect(toHistoryDay(dto)).toEqual({
      date: '2026-11-13',
      totalMinutes: 90,
      completedCount: 1,
      totalCount: 1,
      entries: [entry],
    });
  });

  it('maps a task', () => {
    expect(toTask({ id: 3, title: 'Read' })).toEqual({ id: 3, title: 'Read' });
  });

  describe('toEntryUpdateDto', () => {
    it('renames the fields that are set', () => {
      expect(toEntryUpdateDto({ plannedMinutes: 60, completed: true, notes: 'x' })).toEqual({
        planned_minutes: 60,
        completed: true,
        notes: 'x',
      });
    });

    it('leaves out fields that are not set', () => {
      expect(toEntryUpdateDto({ notes: 'only notes' })).toEqual({ notes: 'only notes' });
    });

    it('keeps false and zero, because they are real values', () => {
      expect(toEntryUpdateDto({ plannedMinutes: 0, completed: false })).toEqual({
        planned_minutes: 0,
        completed: false,
      });
    });
  });
});
