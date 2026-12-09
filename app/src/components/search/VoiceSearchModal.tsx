import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { useLanguage } from '@/context/LanguageContext';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { ParsedVoiceSearch, parseVoiceQuery } from '@/utils/voiceQueryParser';

interface VoiceSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onApplyVoiceQuery: (parsed: ParsedVoiceSearch, rawText: string) => void;
}

const VOICE_PRESETS_EN = [
  'Running shoes under 4000',
  'Trail shoes',
  'Chelsea Boot',
  'Women running',
  'Cheapest shoes',
];

const VOICE_PRESETS_AM = [
  'የሩጫ ጫማ ከ 4000 በታች',
  'የተራራ ጫማ',
  'ቦት ጫማ',
  'የሴቶች ሩጫ',
  'ርካሽ ጫማ',
];

export const VoiceSearchModal: React.FC<VoiceSearchModalProps> = ({
  visible,
  onClose,
  onApplyVoiceQuery,
}) => {
  const { language, t } = useLanguage();
  const [spokenText, setSpokenText] = useState<string>('');
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible) return;
    setSpokenText('');
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.18, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, visible]);

  const submitVoice = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const parsed = parseVoiceQuery(clean);
    onApplyVoiceQuery(parsed, clean);
    onClose();
  };

  const presets = language === 'am' ? VOICE_PRESETS_AM : VOICE_PRESETS_EN;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={styles.backdropPress} onPress={onClose}>
          <Pressable style={[styles.card, shadow.floating]} onPress={() => {}}>
            <View style={styles.topRow}>
              <Text style={styles.title}>{t('voiceSearchTitle')}</Text>
              <Pressable onPress={onClose} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            {/* Pulsing Mic Emblem */}
            <View style={styles.micStage}>
              <Animated.View
                style={[styles.micRing, { transform: [{ scale: pulse }] }]}
              />
              <View style={[styles.micCircle, shadow.button]}>
                <Ionicons name="mic" size={32} color={colors.white} />
              </View>
            </View>

            <Text style={styles.hint}>{t('voiceSearchHint')}</Text>

            <TextInput
              autoFocus
              value={spokenText}
              onChangeText={setSpokenText}
              onSubmitEditing={() => submitVoice(spokenText)}
              placeholder={t('voiceInputPlaceholder')}
              placeholderTextColor={colors.textMuted}
              returnKeyType="search"
              style={styles.voiceInput}
            />

            {/* Quick Voice Command Chips */}
            <View style={styles.presetsWrap}>
              {presets.map((phrase) => (
                <Pressable
                  key={phrase}
                  onPress={() => submitVoice(phrase)}
                  style={({ pressed }) => [
                    styles.presetChip,
                    pressed && { backgroundColor: colors.primary },
                  ]}
                >
                  <Ionicons name="mic-outline" size={13} color={colors.primary} />
                  <Text style={styles.presetText}>{phrase}</Text>
                </Pressable>
              ))}
            </View>

            <Button
              title={t('searchNow')}
              icon="search-outline"
              disabled={spokenText.trim().length === 0}
              onPress={() => submitVoice(spokenText)}
              fullWidth
            />
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  backdropPress: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 20,
    maxWidth: 430,
    width: '100%',
    alignSelf: 'center',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text,
  },
  micStage: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 92,
    marginVertical: 4,
  },
  micRing: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: 'rgba(52, 195, 143, 0.25)',
  },
  micCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    fontFamily: fontFamily.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 12,
  },
  voiceInput: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: fontFamily.medium,
    fontSize: 14.5,
    color: colors.text,
    marginBottom: 12,
  },
  presetsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceMintCard,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  presetText: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: colors.primary,
  },
});
