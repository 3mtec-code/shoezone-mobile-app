import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage } from '@/api/client';
import { productService } from '@/api/services/productService';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { VisualSearchResult } from '@/types/models';

interface VisualSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onResults: (result: VisualSearchResult, previewUri: string) => void;
}

const STYLE_HINTS = ['', 'running', 'trail', 'casual', 'formal'];

export const VisualSearchModal: React.FC<VisualSearchModalProps> = ({
  visible,
  onClose,
  onResults,
}) => {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [styleHint, setStyleHint] = useState<string>('');
  const [scanning, setScanning] = useState<boolean>(false);

  const runVisualMatch = async (uri: string, mimeType?: string) => {
    setScanning(true);
    try {
      const res = await productService.visualSearch(
        uri,
        mimeType ?? 'image/jpeg',
        styleHint || undefined
      );
      if (res.success && res.data) {
        onResults(res.data, uri);
        onClose();
      }
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setScanning(false);
    }
  };

  const handlePickFromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      showToast('Camera permission is required for Visual Search.', 'error');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.7,
    });
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    setPreviewUri(asset.uri);
    await runVisualMatch(asset.uri, asset.mimeType ?? 'image/jpeg');
  };

  const handlePickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast('Gallery permission is required for Visual Search.', 'error');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.7,
    });
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    setPreviewUri(asset.uri);
    await runVisualMatch(asset.uri, asset.mimeType ?? 'image/jpeg');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={scanning ? undefined : onClose}>
        <Pressable style={[styles.card, shadow.floating]} onPress={() => {}}>
          <View style={styles.topRow}>
            <Text style={styles.title}>{t('visualSearchTitle')}</Text>
            <Pressable onPress={onClose} disabled={scanning} hitSlop={8}>
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <Text style={styles.subtitle}>{t('visualSearchSub')}</Text>

          {/* Optional Style Hint */}
          <View style={styles.hintsRow}>
            {STYLE_HINTS.map((h) => (
              <Chip
                key={h || 'any'}
                label={h ? h.charAt(0).toUpperCase() + h.slice(1) : 'Auto Style'}
                selected={styleHint === h}
                onPress={() => setStyleHint(h)}
              />
            ))}
          </View>

          {previewUri && scanning ? (
            <View style={styles.scanStage}>
              <Image
                source={{ uri: previewUri }}
                contentFit="cover"
                style={styles.previewImg}
              />
              <View style={styles.scanOverlay}>
                <ActivityIndicator size="large" color={colors.white} />
                <Text style={styles.scanningText}>{t('findingMatches')}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.btnGroup}>
              <Button
                title={t('takePhoto')}
                icon="camera-outline"
                onPress={() => void handlePickFromCamera()}
                fullWidth
              />
              <Button
                title={t('chooseGallery')}
                variant="secondary"
                icon="images-outline"
                onPress={() => void handlePickFromGallery()}
                fullWidth
              />
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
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
    marginBottom: 8,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
    marginBottom: 14,
  },
  hintsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  btnGroup: {
    gap: 10,
  },
  scanStage: {
    height: 180,
    borderRadius: radius.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  previewImg: {
    width: '100%',
    height: '100%',
  },
  scanOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(11, 31, 26, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  scanningText: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    color: colors.white,
  },
});
