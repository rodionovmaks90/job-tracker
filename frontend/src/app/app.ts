import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';

import { BoardStore } from './core/board.store';
import { toIsoDate } from './core/date';
import { TaskCard } from './board/task-card/task-card';

// @Component({
//   imports: [RouterOutlet],
//   selector: 'app-root',
//   styleUrl: './app.scss',
//   templateUrl: './app.html',
// })
// export class App {
//   protected readonly title = signal('frontend');
// }

@Component({
  selector: 'app-root',
  imports: [AsyncPipe, TaskCard],
  templateUrl: './app.html',
})
export class App {
  readonly store = inject(BoardStore);

  constructor() {
    this.store.loadDay(toIsoDate());
  }
}
