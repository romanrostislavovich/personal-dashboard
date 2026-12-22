import {slideContext} from './canvas-kit';
import {SLIDE_HEIGHT, SLIDE_SECONDS, SLIDE_WIDTH, Slide} from './slides';
import {YearData} from './year-data';

const FPS = 30;
/** Sharp flat colours at 1080×1920; a minute stays under what Instagram takes. */
const BITRATE = 8_000_000;

/** A slide as a picture: everything has arrived by its last moment. */
export async function slideToPng(
  slide: Slide,
  data: YearData,
  index: number,
): Promise<File> {
  const {canvas, context} = createCanvas();
  slide.draw(context, data, SLIDE_SECONDS);
  const blob = await new Promise<Blob | null>(resolve =>
    canvas.toBlob(resolve, 'image/png'),
  );
  if (!blob) {
    throw new Error('The picture could not be made');
  }
  const number = String(index + 1).padStart(2, '0');
  return new File([blob], `my-2026-${number}-${slide.id}.png`, {
    type: 'image/png',
  });
}

/** `false` — the browser cannot encode H.264, the only video Instagram takes from everyone. */
export async function canMakeVideo(): Promise<boolean> {
  const {canEncodeVideo} = await import('mediabunny');
  return canEncodeVideo('avc', {
    width: SLIDE_WIDTH,
    height: SLIDE_HEIGHT,
    bitrate: BITRATE,
  });
}

/**
 * All slides as one MP4, frame by frame on this device (not a recording of the screen: a slow
 * phone takes longer but drops nothing). `signal` stops it.
 */
export async function slidesToVideo(
  slides: readonly Slide[],
  data: YearData,
  onProgress: (share: number) => void,
  signal: AbortSignal,
): Promise<File> {
  const {BufferTarget, CanvasSource, Mp4OutputFormat, Output} =
    await import('mediabunny');
  const {canvas, context} = createCanvas();
  const target = new BufferTarget();
  const output = new Output({format: new Mp4OutputFormat(), target});
  const source = new CanvasSource(canvas, {codec: 'avc', bitrate: BITRATE});
  output.addVideoTrack(source, {frameRate: FPS});
  await output.start();

  const perSlide = SLIDE_SECONDS * FPS;
  const total = perSlide * slides.length;
  try {
    for (let frame = 0; frame < total; frame++) {
      signal.throwIfAborted();
      const slide = slides[Math.floor(frame / perSlide)];
      slide.draw(context, data, (frame % perSlide) / FPS);
      await source.add(frame / FPS, 1 / FPS);
      if (frame % 10 === 0) {
        onProgress(frame / total);
        // Lets the page draw the progress and take a press on "Cancel".
        await new Promise(resolve => setTimeout(resolve));
      }
    }
    await output.finalize();
  } catch (error) {
    await output.cancel().catch(() => undefined);
    throw error;
  }
  return new File([target.buffer as ArrayBuffer], 'my-2026.mp4', {
    type: 'video/mp4',
  });
}

function createCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = SLIDE_WIDTH;
  canvas.height = SLIDE_HEIGHT;
  return {canvas, context: slideContext(canvas)};
}
