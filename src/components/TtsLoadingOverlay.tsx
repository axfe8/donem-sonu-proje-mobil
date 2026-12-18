// Gemini Noral TTS yaniti hazirlanirken (en fazla 4 saniye) ekran gecisini engelleyen
// yuksek kontrastli erisilebilir bekleme katmani.

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';

import { RADIUS, SPACING } from '@/constants/colors';
import { FONT_FAMILY, scaledSize } from '@/constants/typography';
import { usePreferences } from '@/context/PreferencesContext';
import { subscribeTtsLoading } from '@/services/speechService';

export function TtsLoadingOverlay() {
  const { colors, preferences } = usePreferences();
  const [visible, setVisible] = useState(false);

  // speechService uzerindeki hazirlanma durumunu dinler.
  useEffect(() => {
    return subscribeTtsLoading(setVisible);
  }, []);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      // Android geri tusunun bekleme suresince ekrani degistirmesini engeller.
      onRequestClose={() => {}}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.primary,
            },
          ]}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text
            style={[
              styles.title,
              {
                color: colors.onSurface,
                fontSize: scaledSize(20, preferences.largeText),
              },
            ]}>
            Sesli Yanıt Hazırlanıyor...
          </Text>
          <Text
            style={[
              styles.subtitle,
              {
                color: colors.onSurfaceVariant,
                fontSize: scaledSize(16, preferences.largeText),
              },
            ]}>
            Lütfen birkaç saniye bekleyin.
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 19, 24, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.page,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    padding: 24,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  title: {
    fontFamily: FONT_FAMILY.lexendSemiBold,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FONT_FAMILY.openSansRegular,
    textAlign: 'center',
  },
});
