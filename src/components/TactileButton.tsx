// Akrep Tasarim Sistemine uygun yuksek kontrastli ve dokunsal (4px alt kenarlikli) buton bileseni.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from 'react-native';

import { RADIUS, SPACING } from '@/constants/colors';
import { FONT_FAMILY, scaledSize } from '@/constants/typography';
import { usePreferences } from '@/context/PreferencesContext';

export type TactileButtonVariant =
  | 'primary'
  | 'secondary'
  | 'teal'
  | 'danger'
  | 'successOutline';

interface TactileButtonProps {
  label: string;
  onPress: () => void;
  variant?: TactileButtonVariant;
  iconName?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  minHeight?: number;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export function TactileButton({
  label,
  onPress,
  variant = 'primary',
  iconName,
  minHeight = 64,
  loading = false,
  disabled = false,
  style,
}: TactileButtonProps) {
  const { colors, preferences } = usePreferences();

  // Varyanta gore arkaplan, kenarlik ve metin renklerini belirler.
  const palette = {
    primary: {
      bg: colors.primary,
      border: colors.primary,
      text: colors.onPrimary,
    },
    secondary: {
      bg: colors.surface,
      border: colors.primary,
      text: colors.primary,
    },
    teal: {
      bg: colors.secondaryContainer,
      border: colors.secondary,
      text: colors.onSecondaryContainer,
    },
    danger: {
      bg: colors.errorContainer,
      border: colors.error,
      text: colors.onErrorContainer,
    },
    successOutline: {
      bg: colors.surface,
      border: colors.success,
      text: colors.success,
    },
  }[variant];

  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: isDisabled ? 0.6 : pressed ? 0.88 : 1,
          transform: [{ translateY: pressed ? 1 : 0 }],
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={palette.text} size="small" />
      ) : (
        iconName && <MaterialCommunityIcons name={iconName} size={24} color={palette.text} />
      )}
      <Text
        style={[
          styles.label,
          {
            color: palette.text,
            fontSize: scaledSize(18, preferences.largeText),
          },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  label: {
    fontFamily: FONT_FAMILY.openSansBold,
    textAlign: 'center',
    letterSpacing: 0.1,
  },
});
