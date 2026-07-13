import React from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useDownloads } from '@/context/DownloadsContext';
import { ActiveDownloadCard } from '@/components/ActiveDownloadCard';
import { CompletedItemCard } from '@/components/CompletedItemCard';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState } from '@/components/EmptyState';

export default function ArchiveScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    activeDownloads,
    completedVideos,
    completedAudio,
    completedOther,
    pauseDownload,
    resumeDownload,
    cancelDownload,
    retryDownload,
    removeDownload,
  } = useDownloads();

  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const hasCompleted = completedVideos.length + completedAudio.length + completedOther.length > 0;
  const isEmpty = activeDownloads.length === 0 && !hasCompleted;

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + webTopInset + 20, paddingBottom: insets.bottom + 120 },
      ]}
    >
      <Text style={[styles.pageTitle, { color: colors.foreground }]}>Archive</Text>

      {isEmpty ? (
        <EmptyState
          icon="archive"
          title="Your archive is empty"
          subtitle="Downloaded files will appear here, grouped by type."
        />
      ) : (
        <View style={styles.groups}>
          {activeDownloads.length > 0 ? (
            <View>
              <SectionHeader title="Active" count={activeDownloads.length} />
              <View style={styles.list}>
                {activeDownloads.map((item) => (
                  <ActiveDownloadCard
                    key={item.id}
                    item={item}
                    onPause={() => pauseDownload(item.id)}
                    onResume={() => resumeDownload(item.id)}
                    onCancel={() => cancelDownload(item.id)}
                    onRetry={() => retryDownload(item.id)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {completedVideos.length > 0 ? (
            <View>
              <SectionHeader title="Video" count={completedVideos.length} />
              <View style={styles.list}>
                {completedVideos.map((item) => (
                  <CompletedItemCard key={item.id} item={item} onDelete={() => removeDownload(item.id)} />
                ))}
              </View>
            </View>
          ) : null}

          {completedAudio.length > 0 ? (
            <View>
              <SectionHeader title="Audio" count={completedAudio.length} />
              <View style={styles.list}>
                {completedAudio.map((item) => (
                  <CompletedItemCard key={item.id} item={item} onDelete={() => removeDownload(item.id)} />
                ))}
              </View>
            </View>
          ) : null}

          {completedOther.length > 0 ? (
            <View>
              <SectionHeader title="Other" count={completedOther.length} />
              <View style={styles.list}>
                {completedOther.map((item) => (
                  <CompletedItemCard key={item.id} item={item} onDelete={() => removeDownload(item.id)} />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: 20,
    gap: 20,
  },
  pageTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
  },
  groups: {
    gap: 24,
  },
  list: {
    gap: 10,
  },
});
