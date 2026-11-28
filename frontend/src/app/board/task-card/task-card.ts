import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';

import { Entry, EntryUpdate } from '../../core/models';
import { TIME_OPTIONS } from '../../core/time';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinct, distinctUntilChanged } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-task-card',
  imports: [ReactiveFormsModule],
  templateUrl: './task-card.html',
  styleUrl: './task-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskCard {
  readonly entry = input.required<Entry>();
  readonly changed = output<EntryUpdate>();
  readonly notesChanged = output<string>();
  readonly deleted = output<void>();
  protected readonly confirming = signal(false);

  readonly timeOptions = TIME_OPTIONS;
  readonly notesControl = new FormControl('', { nonNullable: true });

  constructor () {
    this.notesControl.valueChanges
      .pipe(debounceTime(600), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((value) => this.notesChanged.emit(value));
  }

  ngOnInit(): void {
    this.notesControl.setValue(this.entry().notes, { emitEvent: false });
  }

  onMinutesChange(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    this.changed.emit({ plannedMinutes: value });
  }

  onCompletedChange(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.changed.emit({ completed: checked });
  }

  confirmDelete(): void {
    this.confirming.set(false);
    this.deleted.emit();
  }
}
