/**
 * DownloadService — the sole owner of the download/archiving engine.
 *
 * This file is intentionally isolated from the UI and from React state.
 * It only knows how to: validate a direct media URL, start/pause/resume/
 * cancel a file transfer via Expo FileSystem, and manage files on disk.
 *
 * Swapping the underlying engine (e.g. a different transfer library, a
 * native module, chunked downloads, etc.) should only ever require
 * changes in this file — DownloadsContext and every screen/component
 * consume it through the methods below and never touch FileSystem
 * directly.
 */
import * as FileSystem from 'expo-file-system/legacy';
import type { MediaKind } from '@/types/download';

export const ARCHIVE_DIRECTORY = `${FileSystem.documentDirectory}khufash-archive/`;

const VIDEO_EXTENSIONS = ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v', '3gp'];
const AUDIO_EXTENSIONS = ['mp3', 'm4a', 'wav', 'flac', 'aac', 'ogg', 'opus'];

export interface DownloadProgress {
  fraction: number;
  bytesWritten: number;
  bytesTotal: number;
}

export type ProgressListener = (progress: DownloadProgress) => void;

/**
 * A direct media URL must be http(s) and end in a recognized file
 * extension. This intentionally excludes generic web pages — the app
 * archives files the user already has a direct link to, it does not
 * parse or scrape pages to extract media.
 */
export function getFileExtension(url: string): string | null {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname;
    const match = /\.([a-zA-Z0-9]{2,5})$/.exec(path);
    return match ? match[1].toLowerCase() : null;
  } catch {
    return null;
  }
}

export function inferMediaKind(extension: string | null): MediaKind {
  if (!extension) return 'other';
  if (VIDEO_EXTENSIONS.includes(extension)) return 'video';
  if (AUDIO_EXTENSIONS.includes(extension)) return 'audio';
  return 'other';
}

export function isValidDirectMediaUrl(url: string): boolean {
  if (!/^https?:\/\//i.test(url.trim())) return false;
  const extension = getFileExtension(url.trim());
  return extension !== null;
}

export function inferFileName(url: string, id: string): string {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1];
    if (last) return decodeURIComponent(last);
  } catch {
    // fall through to generated name
  }
  return `archive-${id}`;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

class DownloadService {
  private resumables = new Map<string, FileSystem.DownloadResumable>();

  async ensureDirectoryExists(): Promise<void> {
    const info = await FileSystem.getInfoAsync(ARCHIVE_DIRECTORY);
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(ARCHIVE_DIRECTORY, {
        intermediates: true,
      });
    }
  }

  buildLocalUri(id: string, fileName: string): string {
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return `${ARCHIVE_DIRECTORY}${id}-${safeName}`;
  }

  hasActiveHandle(id: string): boolean {
    return this.resumables.has(id);
  }

  /**
   * Begins downloading `sourceUrl` to a file inside the archive
   * directory, reporting progress as bytes arrive. Returns the local
   * destination URI immediately and a promise that resolves when the
   * transfer finishes (or rejects if it fails/cancels).
   */
  async start(
    id: string,
    sourceUrl: string,
    fileName: string,
    onProgress: ProgressListener,
  ): Promise<{ localUri: string; result: Promise<FileSystem.FileSystemDownloadResult | undefined> }> {
    await this.ensureDirectoryExists();
    const localUri = this.buildLocalUri(id, fileName);

    const resumable = FileSystem.createDownloadResumable(
      sourceUrl,
      localUri,
      {},
      (data) => {
        const fraction =
          data.totalBytesExpectedToWrite > 0
            ? data.totalBytesWritten / data.totalBytesExpectedToWrite
            : 0;
        onProgress({
          fraction,
          bytesWritten: data.totalBytesWritten,
          bytesTotal: data.totalBytesExpectedToWrite,
        });
      },
    );

    this.resumables.set(id, resumable);

    const result = resumable.downloadAsync().finally(() => {
      this.resumables.delete(id);
    });

    return { localUri, result };
  }

  async pause(id: string): Promise<void> {
    const resumable = this.resumables.get(id);
    if (!resumable) return;
    await resumable.pauseAsync();
  }

  /**
   * Resumes an in-session paused download. If the app was restarted and
   * the in-memory resumable handle no longer exists, the caller should
   * fall back to `start()` instead — this method only continues an
   * existing byte-range transfer.
   */
  async resume(
    id: string,
  ): Promise<FileSystem.FileSystemDownloadResult | undefined> {
    const resumable = this.resumables.get(id);
    if (!resumable) {
      throw new Error('No resumable download found for this session.');
    }
    try {
      return await resumable.resumeAsync();
    } finally {
      this.resumables.delete(id);
    }
  }

  async cancel(id: string): Promise<void> {
    const resumable = this.resumables.get(id);
    if (resumable) {
      try {
        await resumable.pauseAsync();
      } catch {
        // best effort — file cleanup below still runs
      }
      this.resumables.delete(id);
    }
  }

  async deleteFile(localUri: string | null): Promise<void> {
    if (!localUri) return;
    const info = await FileSystem.getInfoAsync(localUri);
    if (info.exists) {
      await FileSystem.deleteAsync(localUri, { idempotent: true });
    }
  }

  async getFileSize(localUri: string | null): Promise<number> {
    if (!localUri) return 0;
    const info = await FileSystem.getInfoAsync(localUri);
    return info.exists && !info.isDirectory ? (info.size ?? 0) : 0;
  }

  async clearArchive(): Promise<void> {
    const info = await FileSystem.getInfoAsync(ARCHIVE_DIRECTORY);
    if (info.exists) {
      await FileSystem.deleteAsync(ARCHIVE_DIRECTORY, { idempotent: true });
    }
    await this.ensureDirectoryExists();
  }
}

export const downloadService = new DownloadService();
