// 3 sekmeli ana uygulama kabugu: Asistan, Ozet ve Onay.
// Figma tasarimindaki ozel cerceveli alt menuyu (CustomTabBar) kullanir.

import { Tabs } from 'expo-router';
import React from 'react';

import { CustomTabBar } from '@/components/CustomTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}>
      <Tabs.Screen name="index" options={{ title: 'Asistan' }} />
      <Tabs.Screen name="summary" options={{ title: 'Özet' }} />
      <Tabs.Screen name="confirm" options={{ title: 'Onay' }} />
    </Tabs>
  );
}
