// Figma tasarimindaki 3 sekmeli (Asistan, Ozet, Onay) yuksek kontrastli alt gezinme cubugu.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RADIUS, SPACING } from '@/constants/colors';
import { FONT_FAMILY, scaledSize } from '@/constants/typography';
import { usePendingTransaction } from '@/context/PendingTransactionContext';
import { usePreferences } from '@/context/PreferencesContext';

// Sekme adina gore gosterilecek ikon ve Turkce etiket eslesmesi.
const TAB_CONFIG: Record<
  string,
  {
    label: string;
    icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  }
> = {
  index: { label: 'Asistan', icon: 'microphone-outline' },
  summary: { label: 'Özet', icon: 'chart-bar' },
  confirm: { label: 'Onay', icon: 'receipt-text-outline' },
};

// Expo Router SDK 58 Tabs tabBar bilesenine aktarilan sekme durumu ve gecis fonksiyonu.
interface CustomTabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  navigateToTab: (routeKey: string) => void;
}

export function CustomTabBar({ state, navigateToTab }: CustomTabBarProps) {
  const { colors, preferences } = usePreferences();
  const { pendingAction } = usePendingTransaction();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.outerContainer,
        {
          backgroundColor: colors.background,
          paddingBottom: Math.max(insets.bottom, 12),
        },
      ]}>
      <View
        style={[
          styles.navBar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.outline,
          },
        ]}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const config = TAB_CONFIG[route.name] || {
            label: route.name,
            icon: 'circle-outline',
          };

          const handlePress = () => {
            if (!isFocused) {
              navigateToTab(route.key);
            }
          };

          const showBadge = route.name === 'confirm' && Boolean(pendingAction);

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={config.label}
              onPress={handlePress}
              style={[
                styles.tabItem,
                {
                  backgroundColor: isFocused ? colors.primary : colors.surface,
                },
              ]}>
              <View style={styles.iconRow}>
                <MaterialCommunityIcons
                  name={config.icon}
                  size={24}
                  color={isFocused ? colors.onPrimary : colors.onSurface}
                />
                {showBadge && (
                  <View
                    style={[
                      styles.badgeDot,
                      { backgroundColor: colors.error, borderColor: colors.surface },
                    ]}
                  />
                )}
              </View>
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: isFocused ? colors.onPrimary : colors.onSurface,
                    fontSize: scaledSize(15, preferences.largeText),
                  },
                ]}>
                {config.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    paddingHorizontal: SPACING.page,
    paddingTop: SPACING.sm,
  },
  navBar: {
    flexDirection: 'row',
    gap: SPACING.sm,
    padding: 6,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
  },
  tabItem: {
    flex: 1,
    minHeight: 58,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  iconRow: {
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: -2,
    right: -6,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  tabLabel: {
    fontFamily: FONT_FAMILY.openSansBold,
  },
});
