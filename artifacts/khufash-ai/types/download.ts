/**
 * Shared types for the download archive feature.
 *
 * Kept separate from DownloadService and DownloadsContext so either can be
 * swapped out independently without redefining the shape of a download.
 */

export type MediaKind = 'video' | 'audio' | 'other';

export type DownloadStatus =
  | 'downloading'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'canceled';

export interface DownloadItem {
  id: string;
  url: string;
  fileName: string;
  kind: MediaKind;
  status: DownloadStatus;
  progress: number; // 0..1
  bytesWritten: number;
  bytesTotal: number;
  localUri: string | null;
  createdAt: number;
  completedAt: number | null;
  error: string | null;
}
