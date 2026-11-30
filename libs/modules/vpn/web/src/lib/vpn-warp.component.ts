import {DatePipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatCardModule} from '@angular/material/card';
import {MatChipsModule} from '@angular/material/chips';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoPipe, TranslocoService} from '@jsverse/transloco';
import {VpnWarp, vpnWarpDomainSchema} from '@pd/contracts';
import {firstValueFrom} from 'rxjs';
import {VpnApi} from './vpn.api';
import {vpnErrorKey} from './vpn-errors';

/**
 * Cloudflare WARP as the exit of a few sites (Preply first): Cloudflare keeps asking the
 * server's datacenter address "are you a robot", WARP's address it lets through. The state and
 * the list of those sites, which the owner changes here (on the server, like the devices).
 */
@Component({
  selector: 'pd-vpn-warp',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    TranslocoPipe,
  ],
  templateUrl: './vpn-warp.component.html',
  styleUrl: './vpn-warp.component.scss',
})
export class VpnWarpComponent {
  private readonly api = inject(VpnApi);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  readonly warp = input.required<VpnWarp>();
  readonly changed = output<void>();

  protected readonly draft = signal('');
  protected readonly invalid = signal(false);
  protected readonly saving = signal(false);

  protected add(): void {
    const parsed = vpnWarpDomainSchema.safeParse(this.draft());
    if (!parsed.success) {
      this.invalid.set(true);
      return;
    }
    const domains = this.warp().domains;
    if (!domains.includes(parsed.data)) {
      void this.save([...domains, parsed.data]);
    }
    this.draft.set('');
  }

  protected remove(domain: string): void {
    void this.save(this.warp().domains.filter(item => item !== domain));
  }

  protected type(value: string): void {
    this.draft.set(value);
    this.invalid.set(false);
  }

  private async save(domains: string[]): Promise<void> {
    this.saving.set(true);
    try {
      await firstValueFrom(this.api.setWarpDomains({domains}));
      this.changed.emit();
    } catch (error) {
      this.snackBar.open(
        this.transloco.translate(vpnErrorKey(error)),
        this.transloco.translate('core.actions.ok'),
        {duration: 6000},
      );
    } finally {
      this.saving.set(false);
    }
  }
}
