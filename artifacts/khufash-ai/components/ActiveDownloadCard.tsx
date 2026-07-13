import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { ProgressBar } from '@/components/ProgressBar';
import { formatBytes } from '@/services/DownloadService';
import type { DownloadItem } from '@/types/download';

const KIND_ICON: Record<DownloadItem['kind'], React.ComponentProps<typeof Feather>['name']> = {
  video: 'film',
  audio: 'music',
  other: 'file',
};

interface ActiveDownloadCardProps {
  item: DownloadItem;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
  onRetry: () => void;
}

export function ActiveDownloadCard({
  item,
  onPause,
  onResume,
  onCancel,
  onRetry,
}: ActiveDownloadCardProps) {
  const colors = useColors();
  const isFailed = item.status === 'failed';
  const isPaused = item.status === 'paused';

  const statusLabel = isFailed
    ? item.error || 'Download failed'
    : isPaused
      ? 'Paused'
      : `${Math.round(item.progress * 100)}%`;

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.row}>
        <View style={[styles.iconWrap, { backgroundColor: colors.muted }]}>
          <Feather name={KIND_ICON[item.kind]} size={18} color={colors.secondary} />
        </View>
        <View style={styles.info}>
          <Text numberOfLines={1} style={[styles.fileName, { color: colors.foreground }]}>
            {item.fileName}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.status, { color: isFailed ? colors.destructive : colors.mutedForeground }]}
          >
            {statusLabel}
            {!isFailed && item.bytesTotal > 0
              ? ` · ${formatBytes(item.bytesWritten)} / ${formatBytes(item.bytesTotal)}`
              : ''}
          </Text>
        </View>
        <View style={styles.actions}>
          {isFailed ? (
            <Pressable
              onPress={onRetry}
              hitSlop={10}
              style={[styles.actionButton, { backgroundColor: colors.muted }]}
            >
              <Feather name="refresh-cw" size={16} color={colors.foreground} />
            </Pressable>
          ) : (
            <Pressable
              onPress={isPaused ? onResume : onPause}
              hitSlop={10}
              style={[styles.actionButton, { backgroundColor: colors.muted }]}
            >
              <Feather
                name={isPaused ? 'play' : 'pause'}
                size={16}
                color={colors.foreground}
              />
            </Pressable>
          )}
          <Pressable
            onPress={onCancel}
            hitSlop={10}
            style={[styles.actionButton, { backgroundColor: colors.muted }]}
          >
            <Feather name="x" size={16} color={colors.destructive} />
          </Pressable>
        </View>
      </View>
      {!isFailed ? (
        <View style={styles.progressWrap}>
          <ProgressBar progress={item.progress} tone={isPaused ? 'muted' : 'primary'} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 3,
  },
  fileName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  status: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressWrap: {
    marginLeft: 52,
  },
});
