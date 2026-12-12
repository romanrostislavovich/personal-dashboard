import {ChangeDetectionStrategy, Component} from '@angular/core';
import {LivePulseComponent} from './live-pulse.component';

/** Home widget: the live pulse from the band. */
@Component({
  selector: 'pd-live-pulse-widget',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LivePulseComponent],
  template: `<pd-live-pulse [compact]="true" />`,
})
export class LivePulseWidget {}
