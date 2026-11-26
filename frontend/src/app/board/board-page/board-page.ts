import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { BoardStore } from '../../core/board.store';
import { toIsoDate } from '../../core/date';
import { EntryUpdate } from '../../core/models';
import { formatMinutes } from '../../core/time';
import { TaskCard } from '../task-card/task-card';

@Component({
  selector: 'app-board-page',
  imports: [TaskCard, DatePipe],
  templateUrl: './board-page.html',
  styleUrl: './board-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardPage {
  protected readonly store = inject(BoardStore);

  protected readonly plannedLabel = computed(() => {
    const minutes = this.store.progress().plannedMinutes;
    return minutes === 0 ? '0 min' : formatMinutes(minutes);
  });

  protected readonly percentDone = computed(() => {
    const { done, total } = this.store.progress();
    return total === 0 ? 0 : Math.round((done / total) * 100);
  });

  constructor() {
    this.store.loadDay(toIsoDate());
  }

  onEntryChanged(taskId: number, changes: EntryUpdate): void {
    this.store.updateEntry(taskId, changes);
  }

  onNotesChanged(taskId: number, notes: string): void {
    this.store.saveNotes(taskId, notes);
  }
}
