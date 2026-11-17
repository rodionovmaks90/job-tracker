// import { Component, signal } from '@angular/core';
// import { RouterOutlet } from '@angular/router';

import { AsyncPipe, JsonPipe } from '@angular/common';
import { Component, inject } from '@angular/core';

import { BoardApiService } from './core/board-api.service';
import { toIsoDate } from './core/date';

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
  imports: [AsyncPipe, JsonPipe],
  template: `<pre>{{ day$ | async | json }}</pre>`,
})
export class App {
  private readonly api = inject(BoardApiService);
  readonly day$ = this.api.getDay(toIsoDate());
}
