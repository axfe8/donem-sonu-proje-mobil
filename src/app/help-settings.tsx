// Yardim ve Ayarlar ekrani (Ust bardaki "Yardim" dugmesinden acilir).
// Kullanim ipuclari, erisilebilirlik ayarlari, hibrit e-posta yedekleme ve veri silme islemlerini barindirir.

import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';
import { TactileButton } from '@/components/TactileButton';
import { RADIUS, SPACING } from '@/constants/colors';
import { FONT_FAMILY, scaledSize } from '@/constants/typography';
import { useAuth } from '@/context/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useDebts } from '@/hooks/useDebts';
import { useTransactions } from '@/hooks/useTransactions';
import { getTurkishAuthError } from '@/services/authService';
import { clearAllChatMessages } from '@/services/chatRepository';
import { stopSpeaking } from '@/services/speechService';

export default function HelpSettingsScreen() {
  const { uid, isAnonymous, email, linkEmailAccount, loginWithEmailAccount, logoutToAnonymous } =
    useAuth();
  const { colors, preferences, updatePreference } = usePreferences();
  const { wipeAllTransactions } = useTransactions();
  const { wipeAllDebts } = useDebts();

  // Hibrit hesap yedekleme / giris form durumu.
  const [authMode, setAuthMode] = useState<'none' | 'link' | 'login'>('none');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Anonim hesabi e-postaya baglama veya mevcut hesaba giris yapma islemi.
  const handleAuthSubmit = async () => {
    if (!emailInput.trim() || passwordInput.length < 6) {
      setAuthMessage('Lütfen geçerli bir e-posta ve en az 6 karakterli şifre girin.');
      return;
    }

    try {
      setAuthBusy(true);
      setAuthMessage(null);

      if (authMode === 'link') {
        await linkEmailAccount(emailInput, passwordInput);
        Alert.alert('Hesap Yedeklendi', 'Verileriniz artık e-posta adresinizle güvence altında.');
      } else if (authMode === 'login') {
        await loginWithEmailAccount(emailInput, passwordInput);
        Alert.alert('Giriş Yapıldı', 'Kayıtlı verileriniz yüklendi.');
      }

      setAuthMode('none');
      setEmailInput('');
      setPasswordInput('');
    } catch (err) {
      setAuthMessage(getTurkishAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  // Cift onayli tum verileri silme islemi.
  const handleDeleteAllData = () => {
    Alert.alert(
      'Tüm Veriler Silinsin mi?',
      'Tüm gelir, gider ve sohbet kayıtlarınız kalıcı olarak silinecektir. Bu işlem geri alınamaz.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Evet, Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsDeleting(true);
              await wipeAllTransactions();
              await wipeAllDebts();
              if (uid) {
                await clearAllChatMessages(uid);
              }
              Alert.alert('Temizlendi', 'Tüm kayıtlarınız silindi.');
            } catch {
              Alert.alert('Hata', 'Veriler silinirken bir sorun oluştu.');
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <AppHeader title="Yardım ve Ayarlar" mode="back" />

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {/* 1. Kullanim Rehberi */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.secondaryContainer, borderColor: colors.secondary },
            ]}>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons
                name="information-outline"
                size={24}
                color={colors.onSecondaryContainer}
              />
              <Text
                style={[
                  styles.cardTitle,
                  {
                    color: colors.onSecondaryContainer,
                    fontSize: scaledSize(20, preferences.largeText),
                  },
                ]}>
                Nasıl Kullanılır?
              </Text>
            </View>
            <Text
              style={[
                styles.bodyText,
                {
                  color: colors.onSecondaryContainer,
                  fontSize: scaledSize(16, preferences.largeText),
                  lineHeight: scaledSize(26, preferences.largeText),
                },
              ]}>
              {'• Harcama: "Markete 450 lira verdim" deyin.\n• Gelir: "Emekli maaşım 18.500 lira yattı" deyin.\n• Borç: "30.000 TL kredi kartı borcum var" veya "15.000 TL ödedim" deyin.\n• Soru: "Bu ay ne kadar harcadım?" diye sorun.'}
            </Text>
          </View>

          {/* 2. Erisilebilirlik ve Gorunum Ayarlari */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.outline },
            ]}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.onSurface, fontSize: scaledSize(20, preferences.largeText) },
              ]}>
              Görünüm ve Ses Ayarları
            </Text>

            <View style={[styles.settingRow, { borderBottomColor: colors.outlineVariant }]}>
              <View style={styles.settingTextCol}>
                <Text
                  style={[
                    styles.settingTitle,
                    { color: colors.onSurface, fontSize: scaledSize(18, preferences.largeText) },
                  ]}>
                  Yanıtları Sesli Oku
                </Text>
                <Text
                  style={[
                    styles.settingDesc,
                    {
                      color: colors.onSurfaceVariant,
                      fontSize: scaledSize(15, preferences.largeText),
                    },
                  ]}>
                  Asistan yanıtlarını telefonunuz sesli okur.
                </Text>
              </View>
              <Switch
                value={preferences.readAloud}
                onValueChange={(val) => {
                  if (!val) {
                    stopSpeaking();
                  }
                  updatePreference('readAloud', val);
                }}
                trackColor={{ false: colors.outlineVariant, true: colors.primary }}
              />
            </View>

            <View style={[styles.settingRow, { borderBottomColor: colors.outlineVariant }]}>
              <View style={styles.settingTextCol}>
                <Text
                  style={[
                    styles.settingTitle,
                    { color: colors.onSurface, fontSize: scaledSize(18, preferences.largeText) },
                  ]}>
                  Büyük Yazı Modu
                </Text>
                <Text
                  style={[
                    styles.settingDesc,
                    {
                      color: colors.onSurfaceVariant,
                      fontSize: scaledSize(15, preferences.largeText),
                    },
                  ]}>
                  Tüm metin ve rakamları daha büyük gösterir.
                </Text>
              </View>
              <Switch
                value={preferences.largeText}
                onValueChange={(val) => updatePreference('largeText', val)}
                trackColor={{ false: colors.outlineVariant, true: colors.primary }}
              />
            </View>

            <View style={[styles.settingRow, styles.lastRow]}>
              <View style={styles.settingTextCol}>
                <Text
                  style={[
                    styles.settingTitle,
                    { color: colors.onSurface, fontSize: scaledSize(18, preferences.largeText) },
                  ]}>
                  Koyu Tema
                </Text>
                <Text
                  style={[
                    styles.settingDesc,
                    {
                      color: colors.onSurfaceVariant,
                      fontSize: scaledSize(15, preferences.largeText),
                    },
                  ]}>
                  Akşam kullanımında gözü yormayan koyu zemin.
                </Text>
              </View>
              <Switch
                value={preferences.darkMode}
                onValueChange={(val) => updatePreference('darkMode', val)}
                trackColor={{ false: colors.outlineVariant, true: colors.primary }}
              />
            </View>
          </View>

          {/* 3. Hibrit Hesap Yedekleme */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surfaceContainerLow, borderColor: colors.primary },
            ]}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.onSurface, fontSize: scaledSize(20, preferences.largeText) },
              ]}>
              Hesap ve Yedekleme
            </Text>

            <Text
              style={[
                styles.bodyText,
                {
                  color: colors.onSurfaceVariant,
                  fontSize: scaledSize(16, preferences.largeText),
                  lineHeight: scaledSize(24, preferences.largeText),
                },
              ]}>
              {isAnonymous
                ? 'Şu an bu telefona özel şifresiz moddasınız. Telefon değiştirirseniz verilerinizin kaybolmaması için isterseniz e-posta ile yedekleyebilirsiniz.'
                : `Hesabınız yedekli: ${email}`}
            </Text>

            {isAnonymous ? (
              authMode === 'none' ? (
                <View style={styles.buttonStack}>
                  <TactileButton
                    label="E-posta ile Hesabı Yedekle"
                    iconName="shield-account-outline"
                    variant="primary"
                    minHeight={56}
                    onPress={() => {
                      setAuthMode('link');
                      setAuthMessage(null);
                    }}
                  />
                  <TactileButton
                    label="Mevcut Hesabımla Giriş Yap"
                    iconName="login"
                    variant="secondary"
                    minHeight={56}
                    onPress={() => {
                      setAuthMode('login');
                      setAuthMessage(null);
                    }}
                  />
                </View>
              ) : (
                <View style={styles.authForm}>
                  <TextInput
                    value={emailInput}
                    onChangeText={setEmailInput}
                    placeholder="E-posta adresiniz"
                    placeholderTextColor={colors.onSurfaceVariant}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.outline,
                        color: colors.onSurface,
                        fontSize: scaledSize(16, preferences.largeText),
                      },
                    ]}
                  />
                  <TextInput
                    value={passwordInput}
                    onChangeText={setPasswordInput}
                    placeholder="Şifre (en az 6 karakter)"
                    placeholderTextColor={colors.onSurfaceVariant}
                    secureTextEntry
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.outline,
                        color: colors.onSurface,
                        fontSize: scaledSize(16, preferences.largeText),
                      },
                    ]}
                  />
                  {authMessage && (
                    <Text style={[styles.errorText, { color: colors.error }]}>{authMessage}</Text>
                  )}
                  <View style={styles.buttonStack}>
                    <TactileButton
                      label={authMode === 'link' ? 'Hesabı Yedekle' : 'Giriş Yap'}
                      variant="primary"
                      minHeight={56}
                      loading={authBusy}
                      onPress={handleAuthSubmit}
                    />
                    <TactileButton
                      label="Vazgeç"
                      variant="secondary"
                      minHeight={52}
                      onPress={() => setAuthMode('none')}
                    />
                  </View>
                </View>
              )
            ) : (
              <TactileButton
                label="Hesaptan Çıkış Yap"
                iconName="logout"
                variant="secondary"
                minHeight={56}
                onPress={async () => {
                  await logoutToAnonymous();
                  Alert.alert('Çıkış Yapıldı', 'Şifresiz yerel kullanıma geçildi.');
                }}
              />
            )}
          </View>

          {/* 4. Tum Verileri Sil */}
          <TactileButton
            label="Tüm Verilerimi Sil"
            iconName="trash-can-outline"
            variant="danger"
            minHeight={60}
            loading={isDeleting}
            onPress={handleDeleteAllData}
          />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: SPACING.page,
    paddingTop: SPACING.sm,
    gap: SPACING.md,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    gap: SPACING.md,
    paddingBottom: 32,
  },
  card: {
    padding: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    gap: SPACING.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  cardTitle: {
    fontFamily: FONT_FAMILY.lexendSemiBold,
  },
  bodyText: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingVertical: 12,
    borderBottomWidth: 1.5,
  },
  lastRow: {
    borderBottomWidth: 0,
    paddingBottom: 4,
  },
  settingTextCol: {
    flex: 1,
    gap: 2,
  },
  settingTitle: {
    fontFamily: FONT_FAMILY.openSansBold,
  },
  settingDesc: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  buttonStack: {
    gap: SPACING.sm,
    marginTop: 4,
  },
  authForm: {
    gap: SPACING.sm,
    marginTop: 4,
  },
  inputBox: {
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  errorText: {
    fontFamily: FONT_FAMILY.openSansBold,
    fontSize: 15,
  },
});
