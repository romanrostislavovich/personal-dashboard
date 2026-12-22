import {Capacitor} from '@capacitor/core';

/** `shared` — a share sheet was open; `saved` — the files were downloaded. */
export type ShareOutcome = 'shared' | 'saved' | 'cancelled';

/**
 * Gives pictures or a video to other apps: the share sheet of the phone (Instagram, Telegram, …),
 * the one of the browser where it takes files, a download elsewhere.
 */
export async function shareFiles(files: File[]): Promise<ShareOutcome> {
  if (Capacitor.isNativePlatform()) {
    return shareFromPhone(files);
  }
  // On a computer the browser's share sheet has no Instagram: a file is more useful there.
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({files})) {
    try {
      await navigator.share({files});
      return 'shared';
    } catch (error) {
      if ((error as Error).name === 'AbortError') {
        return 'cancelled';
      }
      // The press is too old after a long render: the files are ready, download them.
    }
  }
  await download(files);
  return 'saved';
}

/** The web view has no `navigator.share`: the files go through the cache to the native sheet. */
async function shareFromPhone(files: File[]): Promise<ShareOutcome> {
  const [{Share}, {Directory, Filesystem}] = await Promise.all([
    import('@capacitor/share'),
    import('@capacitor/filesystem'),
  ]);
  const uris: string[] = [];
  for (const file of files) {
    const {uri} = await Filesystem.writeFile({
      path: file.name,
      data: await toBase64(file),
      directory: Directory.Cache,
    });
    uris.push(uri);
  }
  try {
    await Share.share({files: uris});
    return 'shared';
  } catch (error) {
    if (/cancel/i.test((error as Error).message)) {
      return 'cancelled';
    }
    throw error;
  }
}

function toBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Several files come as one zip: browsers ask before a page downloads many. */
async function download(files: File[]): Promise<void> {
  if (files.length === 1) {
    save(files[0], files[0].name);
    return;
  }
  const {zipSync} = await import('fflate');
  const entries: Record<string, Uint8Array> = {};
  for (const file of files) {
    entries[file.name] = new Uint8Array(await file.arrayBuffer());
  }
  // PNGs are compressed already.
  const zip = zipSync(entries, {level: 0}) as Uint8Array<ArrayBuffer>;
  save(new Blob([zip], {type: 'application/zip'}), 'my-2026.zip');
}

function save(blob: Blob, name: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
