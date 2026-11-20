import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { Entry, EntryUpdate } from '../../core/models';
import { TIME_OPTIONS } from '../../core/time';

@Component({
  selector: 'app-task-card',
  templateUrl: './task-card.html',
  styleUrl: './task-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskCard {
  readonly entry = input.required<Entry>();
  readonly changed = output<EntryUpdate>();

  readonly timeOptions = TIME_OPTIONS;

  onMinutesChange(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    this.changed.emit({ plannedMinutes: value });
  }

  onCompletedChange(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.changed.emit({ completed: checked });
  }
}
