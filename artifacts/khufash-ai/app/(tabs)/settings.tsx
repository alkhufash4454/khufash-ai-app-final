import React from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useDownloads, formatBytes } from '@/context/DownloadsContext';

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { downloads, totalStorageBytes, clearArchive } = useDownloads();

  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const completedCount = downloads.filter((d) => d.status === 'completed').length;

  const handleClear = () => {
    if (completedCount === 0) return;
    Alert.alert(
      'Clear archive',
      'This permanently deletes every downloaded file from this device. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear all', style: 'destructive', onPress: () => clearArchive() },
      ],
    );
  };

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + webTopInset + 20, paddingBottom: insets.bottom + 120 },
      ]}
    >
      <Text style={[styles.pageTitle, { color: colors.foreground }]}>Settings</Text>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.row}>
          <View style={[styles.iconWrap, { backgroundColor: colors.muted }]}>
            <Feather name="hard-drive" size={18} color={colors.primary} />
          </View>
          <View style={styles.rowInfo}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>Storage used</Text>
            <Text style={[styles.rowSubtitle, { color: colors.mutedForeground }]}>
              {completedCount} {completedCount === 1 ? 'file' : 'files'} archived on this device
            </Text>
          </View>
          <Text style={[styles.rowValue, { color: colors.secondary }]}>
            {formatBytes(totalStorageBytes)}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={handleClear}
        disabled={completedCount === 0}
        style={({ pressed }) => [
          styles.card,
          styles.row,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            opacity: completedCount === 0 ? 0.5 : pressed ? 0.85 : 1,
          },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: colors.muted }]}>
          <Feather name="trash-2" size={18} color={colors.destructive} />
        </View>
        <View style={styles.rowInfo}>
          <Text style={[styles.rowTitle, { color: colors.foreground }]}>Clear archive</Text>
          <Text style={[styles.rowSubtitle, { color: colors.mutedForeground }]}>
            Delete every downloaded file from this device
          </Text>
        </View>
        <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
      </Pressable>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.row}>
          <View style={[styles.iconWrap, { backgroundColor: colors.muted }]}>
            <Feather name="shield" size={18} color={colors.secondary} />
          </View>
          <View style={styles.rowInfo}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>Personal use only</Text>
            <Text style={[styles.rowSubtitle, { color: colors.mutedForeground }]}>
              Khufash AI archives direct file links you provide — your own media, or
              content explicitly licensed for reuse. All files stay on this device.
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.about}>
        <View style={[styles.badge, { backgroundColor: colors.muted }]}>
          <Feather name="moon" size={20} color={colors.primary} />
        </View>
        <Text style={[styles.aboutName, { color: colors.foreground }]}>Khufash AI</Text>
        <Text style={[styles.aboutVersion, { color: colors.mutedForeground }]}>
          Version {Constants.expoConfig?.version ?? '1.0.0'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: 20,
    gap: 16,
  },
  pageTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    marginBottom: 4,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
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
  rowInfo: {
    flex: 1,
    gap: 3,
  },
  rowTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  rowSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 17,
  },
  rowValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
  },
  about: {
    alignItems: 'center',
    gap: 6,
    marginTop: 24,
  },
  badge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  aboutName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  aboutVersion: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
  },
});
