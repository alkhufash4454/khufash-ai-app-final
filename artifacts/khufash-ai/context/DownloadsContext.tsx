import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import {
  downloadService,
  formatBytes,
  getFileExtension,
  inferFileName,
  inferMediaKind,
  isValidDirectMediaUrl,
} from '@/services/DownloadService';
import type { DownloadItem, DownloadStatus } from '@/types/download';

const STORAGE_KEY = 'khufash:downloads';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

interface DownloadsContextValue {
  downloads: DownloadItem[];
  activeDownloads: DownloadItem[];
  completedVideos: DownloadItem[];
  completedAudio: DownloadItem[];
  completedOther: DownloadItem[];
  isHydrated: boolean;
  addDownload: (url: string) => Promise<{ ok: boolean; message?: string }>;
  pauseDownload: (id: string) => Promise<void>;
  resumeDownload: (id: string) => Promise<void>;
  cancelDownload: (id: string) => Promise<void>;
  removeDownload: (id: string) => Promise<void>;
  retryDownload: (id: string) => Promise<void>;
  clearArchive: () => Promise<void>;
  totalStorageBytes: number;
}

const DownloadsContext = createContext<DownloadsContextValue | null>(null);

export function DownloadsProvider({ children }: { children: React.ReactNode }) {
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const downloadsRef = useRef<DownloadItem[]>([]);
  downloadsRef.current = downloads;

  // Hydrate from AsyncStorage on mount. Any item that was mid-download
  // when the app last closed loses its in-memory resumable handle, so it
  // is marked 'paused' — the user can tap resume to restart the transfer.
  useEffect(() => {
    (async () => {
      try {
        await downloadService.ensureDirectoryExists();
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed: DownloadItem[] = JSON.parse(raw);
          const restored = parsed.map((item) =>
            item.status === 'downloading'
              ? { ...item, status: 'paused' as DownloadStatus }
              : item,
          );
          setDownloads(restored);
        }
      } catch {
        // Corrupt or missing storage — start fresh rather than crash.
      } finally {
        setIsHydrated(true);
      }
    })();
  }, []);

  // Persist on every change, once hydrated.
  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(downloads)).catch(() => {
      // Non-fatal: worst case, history since the last successful write is lost.
    });
  }, [downloads, isHydrated]);

  const updateItem = useCallback((id: string, patch: Partial<DownloadItem>) => {
    setDownloads((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }, []);

  const runTransfer = useCallback(
    async (id: string, url: string, fileName: string) => {
      try {
        const { localUri, result } = await downloadService.start(
          id,
          url,
          fileName,
          (progress) => {
            updateItem(id, {
              progress: progress.fraction,
              bytesWritten: progress.bytesWritten,
              bytesTotal: progress.bytesTotal || downloadsRef.current.find((d) => d.id === id)?.bytesTotal || 0,
            });
          },
        );
        const outcome = await result;
        // If the item was canceled/removed while downloading, don't resurrect it.
        const current = downloadsRef.current.find((d) => d.id === id);
        if (!current || current.status === 'canceled') return;
        if (!outcome) {
          // Paused mid-flight — status already reflects 'paused' from pauseDownload.
          return;
        }
        const fileSize = await downloadService.getFileSize(localUri);
        updateItem(id, {
          status: 'completed',
          progress: 1,
          localUri,
          bytesWritten: fileSize,
          bytesTotal: fileSize,
          completedAt: Date.now(),
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } catch (error) {
        const current = downloadsRef.current.find((d) => d.id === id);
        if (!current || current.status === 'canceled' || current.status === 'paused') return;
        updateItem(id, {
          status: 'failed',
          error: error instanceof Error ? error.message : 'Download failed.',
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      }
    },
    [updateItem],
  );

  const addDownload = useCallback(
    async (rawUrl: string) => {
      const url = rawUrl.trim();
      if (!isValidDirectMediaUrl(url)) {
        return {
          ok: false,
          message: 'Enter a direct link to a media file (must end in .mp4, .mp3, etc).',
        };
      }
      const id = generateId();
      const extension = getFileExtension(url);
      const fileName = inferFileName(url, id);
      const kind = inferMediaKind(extension);

      const item: DownloadItem = {
        id,
        url,
        fileName,
        kind,
        status: 'downloading',
        progress: 0,
        bytesWritten: 0,
        bytesTotal: 0,
        localUri: null,
        createdAt: Date.now(),
        completedAt: null,
        error: null,
      };

      setDownloads((prev) => [item, ...prev]);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      runTransfer(id, url, fileName);
      return { ok: true };
    },
    [runTransfer],
  );

  const pauseDownload = useCallback(
    async (id: string) => {
      await downloadService.pause(id);
      updateItem(id, { status: 'paused' });
    },
    [updateItem],
  );

  const resumeDownload = useCallback(
    async (id: string) => {
      const item = downloadsRef.current.find((d) => d.id === id);
      if (!item) return;
      updateItem(id, { status: 'downloading', error: null });
      if (downloadService.hasActiveHandle(id)) {
        try {
          const outcome = await downloadService.resume(id);
          if (outcome) {
            const fileSize = await downloadService.getFileSize(item.localUri ?? null);
            updateItem(id, {
              status: 'completed',
              progress: 1,
              bytesWritten: fileSize,
              bytesTotal: fileSize,
              completedAt: Date.now(),
            });
          }
        } catch (error) {
          updateItem(id, {
            status: 'failed',
            error: error instanceof Error ? error.message : 'Download failed.',
          });
        }
      } else {
        // No live handle (e.g. app was restarted) — restart the transfer.
        runTransfer(id, item.url, item.fileName);
      }
    },
    [runTransfer, updateItem],
  );

  const cancelDownload = useCallback(async (id: string) => {
    const item = downloadsRef.current.find((d) => d.id === id);
    await downloadService.cancel(id);
    setDownloads((prev) => prev.filter((d) => d.id !== id));
    if (item?.localUri) {
      downloadService.deleteFile(item.localUri).catch(() => {});
    }
  }, []);

  const removeDownload = useCallback(async (id: string) => {
    const item = downloadsRef.current.find((d) => d.id === id);
    if (item?.localUri) {
      await downloadService.deleteFile(item.localUri);
    }
    setDownloads((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const retryDownload = useCallback(
    async (id: string) => {
      const item = downloadsRef.current.find((d) => d.id === id);
      if (!item) return;
      updateItem(id, {
        status: 'downloading',
        error: null,
        progress: 0,
        bytesWritten: 0,
      });
      runTransfer(id, item.url, item.fileName);
    },
    [runTransfer, updateItem],
  );

  const clearArchive = useCallback(async () => {
    await downloadService.clearArchive();
    setDownloads((prev) => prev.filter((d) => d.status === 'downloading' || d.status === 'paused'));
  }, []);

  const activeDownloads = useMemo(
    () => downloads.filter((d) => d.status === 'downloading' || d.status === 'paused' || d.status === 'failed'),
    [downloads],
  );
  const completedVideos = useMemo(
    () => downloads.filter((d) => d.status === 'completed' && d.kind === 'video'),
    [downloads],
  );
  const completedAudio = useMemo(
    () => downloads.filter((d) => d.status === 'completed' && d.kind === 'audio'),
    [downloads],
  );
  const completedOther = useMemo(
    () => downloads.filter((d) => d.status === 'completed' && d.kind === 'other'),
    [downloads],
  );
  const totalStorageBytes = useMemo(
    () => downloads.filter((d) => d.status === 'completed').reduce((sum, d) => sum + (d.bytesWritten || 0), 0),
    [downloads],
  );

  const value: DownloadsContextValue = {
    downloads,
    activeDownloads,
    completedVideos,
    completedAudio,
    completedOther,
    isHydrated,
    addDownload,
    pauseDownload,
    resumeDownload,
    cancelDownload,
    removeDownload,
    retryDownload,
    clearArchive,
    totalStorageBytes,
  };

  return (
    <DownloadsContext.Provider value={value}>
      {children}
    </DownloadsContext.Provider>
  );
}

export function useDownloads() {
  const ctx = useContext(DownloadsContext);
  if (!ctx) {
    throw new Error('useDownloads must be used within a DownloadsProvider');
  }
  return ctx;
}

export { formatBytes };
