import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useDownloads } from '@/context/DownloadsContext';
import { DownloadButton } from '@/components/DownloadButton';
import { ActiveDownloadCard } from '@/components/ActiveDownloadCard';
import { EmptyState } from '@/components/EmptyState';
import { isValidDirectMediaUrl } from '@/services/DownloadService';

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addDownload, activeDownloads, pauseDownload, resumeDownload, cancelDownload, retryDownload } =
    useDownloads();

  const [url, setUrl] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trimmed = url.trim();
  const isValid = trimmed.length > 0 && isValidDirectMediaUrl(trimmed);
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const handleDownload = async () => {
    if (!isValid || isSubmitting) return;
    setIsSubmitting(true);
    setFeedback(null);
    const result = await addDownload(trimmed);
    setIsSubmitting(false);
    if (result.ok) {
      setUrl('');
      setFeedback('Added to your archive.');
    } else {
      setFeedback(result.message ?? 'Something went wrong.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + webTopInset + 24, paddingBottom: insets.bottom + 120 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={[styles.badge, { backgroundColor: colors.muted }]}>
            <Feather name="moon" size={22} color={colors.primary} />
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>Khufash AI</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Archive your own media from a direct link. Nothing leaves your device.
          </Text>
        </View>

        <View style={[styles.inputCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.inputRow}>
            <Feather name="link" size={16} color={colors.mutedForeground} />
            <TextInput
              value={url}
              onChangeText={(text) => {
                setUrl(text);
                if (feedback) setFeedback(null);
              }}
              placeholder="Paste a direct media link…"
              placeholderTextColor={colors.mutedForeground}
              style={[styles.input, { color: colors.foreground }]}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              testID="url-input"
            />
            {url.length > 0 ? (
              <Pressable onPress={() => setUrl('')} hitSlop={10}>
                <Feather name="x-circle" size={18} color={colors.mutedForeground} />
              </Pressable>
            ) : null}
          </View>
          <View style={styles.inputFooter}>
            <Text
              style={[
                styles.hint,
                { color: feedback ? (isValid ? colors.primary : colors.destructive) : colors.mutedForeground },
              ]}
            >
              {feedback ?? 'Supports direct .mp4, .mov, .mp3, .m4a, and similar file links.'}
            </Text>
            <DownloadButton
              onPress={handleDownload}
              isActive={isValid}
              isBusy={isSubmitting}
              disabled={!isValid}
              testID="download-button"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>In progress</Text>
          {activeDownloads.length === 0 ? (
            <EmptyState
              icon="download-cloud"
              title="Nothing downloading yet"
              subtitle="Paste a link above to start your first archive."
            />
          ) : (
            <View style={styles.activeList}>
              {activeDownloads.slice(0, 4).map((item) => (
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
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: 20,
    gap: 28,
  },
  header: {
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 26,
    letterSpacing: 0.3,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 19,
  },
  inputCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
    paddingVertical: 4,
  },
  inputFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  hint: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 16,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
  },
  activeList: {
    gap: 10,
  },
});
