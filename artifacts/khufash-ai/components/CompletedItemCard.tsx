import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import { useColors } from '@/hooks/useColors';
import { formatBytes } from '@/services/DownloadService';
import type { DownloadItem } from '@/types/download';

const KIND_ICON: Record<DownloadItem['kind'], React.ComponentProps<typeof Feather>['name']> = {
  video: 'film',
  audio: 'music',
  other: 'file',
};

interface CompletedItemCardProps {
  item: DownloadItem;
  onDelete: () => void;
}

export function CompletedItemCard({ item, onDelete }: CompletedItemCardProps) {
  const colors = useColors();

  const handleShare = async () => {
    if (Platform.OS === 'web' || !item.localUri) return;
    const available = await Sharing.isAvailableAsync();
    if (available) {
      await Sharing.shareAsync(item.localUri);
    }
  };

  const dateLabel = item.completedAt
    ? new Date(item.completedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      })
    : '';

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: colors.muted }]}>
        <Feather name={KIND_ICON[item.kind]} size={18} color={colors.primary} />
      </View>
      <View style={styles.info}>
        <Text numberOfLines={1} style={[styles.fileName, { color: colors.foreground }]}>
          {item.fileName}
        </Text>
        <Text style={[styles.meta, { color: colors.mutedForeground }]}>
          {formatBytes(item.bytesWritten)} · {dateLabel}
        </Text>
      </View>
      <View style={styles.actions}>
        {Platform.OS !== 'web' ? (
          <Pressable
            onPress={handleShare}
            hitSlop={10}
            style={[styles.actionButton, { backgroundColor: colors.muted }]}
          >
            <Feather name="share" size={16} color={colors.foreground} />
          </Pressable>
        ) : null}
        <Pressable
          onPress={onDelete}
          hitSlop={10}
          style={[styles.actionButton, { backgroundColor: colors.muted }]}
        >
          <Feather name="trash-2" size={16} color={colors.destructive} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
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
  meta: {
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
});
