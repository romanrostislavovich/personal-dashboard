import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {Router} from '@angular/router';
import {TranslocoPipe} from '@jsverse/transloco';
import {DASHBOARD_CLIENT} from '@pd/web-core';
import {slideContext} from './canvas-kit';
import {canMakeVideo, slidesToVideo, slideToPng} from './render';
import {shareFiles} from './share-files';
import {
  loadSlideFonts,
  Slide,
  SLIDE_HEIGHT,
  SLIDE_SECONDS,
  SLIDE_WIDTH,
  slidesFor,
} from './slides';
import {loadYear, YearData} from './year-data';

/** A press shorter than this turns the page; a longer one only held it still. */
const TAP_MS = 250;

/**
 * ONE-OFF, deleted on 2027-01-05 (see README.md here): the year as a story of slides, to be
 * shared as pictures or a video. The screen, the pictures and the video draw the same slides.
 */
@Component({
  selector: 'pd-year-2026-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    TranslocoPipe,
  ],
  templateUrl: './year-2026.page.html',
  styleUrl: './year-2026.page.scss',
  host: {
    // The top layer: over the menu and the messages of the app, wherever the page is placed.
    popover: 'manual',
    '(document:keydown.arrowRight)': 'step(1)',
    '(document:keydown.arrowLeft)': 'step(-1)',
    '(document:keydown.escape)': 'close()',
  },
})
export class Year2026Page {
  private readonly api = inject(DASHBOARD_CLIENT).api;
  private readonly router = inject(Router);
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');

  protected readonly width = SLIDE_WIDTH;
  protected readonly height = SLIDE_HEIGHT;

  protected readonly state = signal<'loading' | 'ready' | 'empty'>('loading');
  protected readonly slides = signal<readonly Slide[]>([]);
  protected readonly index = signal(0);
  /** Seconds since the slide began. */
  protected readonly elapsed = signal(0);
  protected readonly progress = computed(
    () => Math.min(1, this.elapsed() / SLIDE_SECONDS) * 100,
  );

  protected readonly slide = computed(() => this.slides()[this.index()]);

  /** What is being made; the story waits meanwhile. */
  protected readonly making = signal<'picture' | 'pictures' | 'video' | null>(
    null,
  );
  protected readonly videoShare = signal(0);
  /** Made and waiting for a press: a browser opens its share sheet only right after one. */
  protected readonly video = signal<File | null>(null);
  protected readonly message = signal<string | null>(null);

  /** Asked for less motion: finished slides that turn only by a press. */
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)')
    .matches;
  private data: YearData | null = null;
  private held = false;
  private pressedAt = 0;
  private lastFrameAt = 0;
  private frame = 0;
  private videoAbort: AbortController | null = null;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => host.showPopover());
    void this.start();
    inject(DestroyRef).onDestroy(() => {
      cancelAnimationFrame(this.frame);
      this.videoAbort?.abort();
    });
  }

  protected step(by: 1 | -1): void {
    const next = this.index() + by;
    if (this.making() || next < 0 || next >= this.slides().length) {
      return;
    }
    this.index.set(next);
    this.elapsed.set(0);
    this.message.set(null);
  }

  protected press(): void {
    this.held = true;
    this.pressedAt = performance.now();
  }

  /** The left third goes back, the rest goes on, like in every story. */
  protected release(event: PointerEvent): void {
    if (!this.held) {
      return;
    }
    this.held = false;
    if (performance.now() - this.pressedAt < TAP_MS) {
      const area = event.currentTarget as HTMLElement;
      const {left, width} = area.getBoundingClientRect();
      this.step(event.clientX - left < width / 3 ? -1 : 1);
    }
  }

  protected letGo(): void {
    this.held = false;
  }

  protected close(): void {
    void this.router.navigateByUrl('/life/summary?year=2026');
  }

  protected sharePicture(): Promise<void> {
    return this.make('picture', async data => {
      const index = this.index();
      return [await slideToPng(this.slides()[index], data, index)];
    });
  }

  protected shareAllPictures(): Promise<void> {
    return this.make('pictures', async data => {
      const files: File[] = [];
      for (const [index, slide] of this.slides().entries()) {
        files.push(await slideToPng(slide, data, index));
      }
      return files;
    });
  }

  protected async makeVideo(): Promise<void> {
    const ready = this.video();
    if (ready) {
      return this.make('video', async () => [ready]);
    }
    if (this.making() || !this.data) {
      return;
    }
    this.message.set(null);
    this.videoShare.set(0);
    this.making.set('video');
    this.videoAbort = new AbortController();
    try {
      if (!(await canMakeVideo())) {
        this.message.set('life.year2026.noVideo');
        return;
      }
      this.video.set(
        await slidesToVideo(
          this.slides(),
          this.data,
          share => this.videoShare.set(share * 100),
          this.videoAbort.signal,
        ),
      );
      this.message.set('life.year2026.videoReady');
    } catch (error) {
      if (!this.videoAbort.signal.aborted) {
        console.error('The video of the year was not made', error);
        this.message.set('life.year2026.failed');
      }
    } finally {
      this.making.set(null);
    }
  }

  protected cancelVideo(): void {
    this.videoAbort?.abort();
  }

  private async make(
    what: 'picture' | 'pictures' | 'video',
    files: (data: YearData) => Promise<File[]>,
  ): Promise<void> {
    if (this.making() || !this.data) {
      return;
    }
    this.message.set(null);
    this.making.set(what);
    try {
      const outcome = await shareFiles(await files(this.data));
      this.message.set(outcome === 'saved' ? 'life.year2026.saved' : null);
    } catch (error) {
      console.error('The year was not shared', error);
      this.message.set('life.year2026.failed');
    } finally {
      this.making.set(null);
    }
  }

  private async start(): Promise<void> {
    const data = await loadYear(this.api);
    await loadSlideFonts(data);
    this.data = data;
    const slides = slidesFor(data);
    this.slides.set(slides);
    // Without data only the cover and the poster are left.
    this.state.set(slides.length > 2 ? 'ready' : 'empty');
    this.frame = requestAnimationFrame(now => this.tick(now));
  }

  private tick(now: number): void {
    // A tab in the background gets no frames: it must not jump ahead when it is back.
    const passed = Math.min(0.1, (now - (this.lastFrameAt || now)) / 1000);
    this.lastFrameAt = now;
    if (!this.held && !this.still && !this.making()) {
      this.elapsed.update(seconds => seconds + passed);
      if (
        this.elapsed() >= SLIDE_SECONDS &&
        this.index() < this.slides().length - 1
      ) {
        this.step(1);
      }
    }
    const canvas = this.canvas()?.nativeElement;
    const slide = this.slide();
    if (canvas && slide && this.data && this.making() !== 'video') {
      slide.draw(
        slideContext(canvas),
        this.data,
        this.still ? SLIDE_SECONDS : this.elapsed(),
      );
    }
    this.frame = requestAnimationFrame(next => this.tick(next));
  }
}
