// Sesli Asistan sohbet ekranindaki kullanici ve asistan mesaj balonlari.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RADIUS, SPACING } from '@/constants/colors';
import { FONT_FAMILY, scaledSize } from '@/constants/typography';
import { usePreferences } from '@/context/PreferencesContext';
import { speakTurkish } from '@/services/speechService';
import { ChatMessage } from '@/types/finance';
import { formatTime } from '@/utils/formatters';

interface ChatBubbleProps {
  message: ChatMessage;
}

export function ChatBubble({ message }: ChatBubbleProps) {
  const { colors, preferences } = usePreferences();
  const isUser = message.role === 'user';
  const timeText = formatTime(message.createdAt);

  return (
    <View style={[styles.wrapper, isUser ? styles.alignRight : styles.alignLeft]}>
      {/* Mesaj sahibi ve saat etiketi */}
      <Text
        style={[
          styles.metaLabel,
          {
            color: isUser ? colors.primary : colors.secondary,
            fontSize: scaledSize(15, preferences.largeText),
          },
        ]}>
        {isUser ? `Sizin Sesiniz — ${timeText}` : `Yardımcı Asistan — ${timeText}`}
      </Text>

      {/* Yuksek kontrastli mesaj kutusu */}
      <View
        style={[
          styles.bubble,
          isUser
            ? {
                backgroundColor: colors.primary,
                borderColor: colors.primary,
                maxWidth: '92%',
              }
            : {
                backgroundColor: colors.surfaceContainerLow,
                borderColor: colors.outline,
                width: '100%',
              },
        ]}>
        <Text
          style={[
            styles.messageText,
            {
              color: isUser ? colors.onPrimary : colors.onSurface,
              fontSize: scaledSize(18, preferences.largeText),
              lineHeight: scaledSize(28, preferences.largeText),
            },
          ]}>
          {isUser ? `"${message.text}"` : message.text}
        </Text>

        {/* Asistan mesajini istenirse tekrar sesli okuma dugmesi */}
        {!isUser && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bu yanıtı sesli dinle"
            onPress={() => speakTurkish(message.text)}
            style={({ pressed }) => [
              styles.listenButton,
              {
                borderColor: colors.secondary,
                backgroundColor: colors.secondaryContainer,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <MaterialCommunityIcons
              name="volume-high"
              size={18}
              color={colors.onSecondaryContainer}
            />
            <Text
              style={[
                styles.listenLabel,
                {
                  color: colors.onSecondaryContainer,
                  fontSize: scaledSize(14, preferences.largeText),
                },
              ]}>
              Sesli Dinle
            </Text>
          </Pressable>
        )}
      </View>

      {/* Eger bu mesaj onay ekranina yonlendirdiyse bilgi notu gosterir */}
      {message.redirectedToConfirm && (
        <View
          style={[
            styles.redirectNote,
            {
              backgroundColor: colors.secondaryContainer,
              borderColor: colors.secondary,
            },
          ]}>
          <MaterialCommunityIcons
            name="arrow-right"
            size={24}
            color={colors.onSecondaryContainer}
          />
          <Text
            style={[
              styles.redirectText,
              {
                color: colors.onSecondaryContainer,
                fontSize: scaledSize(16, preferences.largeText),
                lineHeight: scaledSize(24, preferences.largeText),
              },
            ]}>
            Sesiniz anlaşıldı, doğrudan{' '}
            <Text style={styles.boldText}>Onay Ekranına</Text> yönlendirildiniz.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: SPACING.xs,
  },
  alignLeft: {
    alignItems: 'flex-start',
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  metaLabel: {
    fontFamily: FONT_FAMILY.openSansBold,
  },
  bubble: {
    padding: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    gap: 10,
  },
  messageText: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  listenButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
  },
  listenLabel: {
    fontFamily: FONT_FAMILY.openSansBold,
  },
  redirectNote: {
    width: '100%',
    marginTop: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: 16,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
  },
  redirectText: {
    flex: 1,
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  boldText: {
    fontFamily: FONT_FAMILY.openSansBold,
  },
});
