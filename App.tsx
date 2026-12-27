import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { NavigationContainer, DefaultTheme, type Theme } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import AppNavigator from './src/navigation/AppNavigator';
import AppText from './src/components/ui/AppText';
import { ShowroomProvider } from './src/store/showroomStore';
import { ProductProvider } from './src/store/productStore';
import { ReceptionistProvider } from './src/store/receptionistStore';
import { BookingProvider } from './src/store/bookingStore';
import { LanguageProvider, useLanguage } from './src/store/languageStore';
import { pickBestDeviceVoice } from './src/data/speech';
import { COLORS } from './src/theme';
import { configureShareBase } from './src/utils/shareUrl';

const NAV_THEME: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: COLORS.primary,
    background: COLORS.background,
    card: COLORS.surface,
    text: COLORS.textPrimary,
    border: COLORS.border,
    notification: COLORS.accent,
  },
};

/** Chọn giọng Enhanced của máy ngay khi đổi ngôn ngữ — tiếp tân nghe tự nhiên hơn. */
const VoiceBootstrap = () => {
  const { language } = useLanguage();
  useEffect(() => {
    void pickBestDeviceVoice(language);
  }, [language]);
  return null;
};

const App = () => {
  const [fontsLoaded, fontError] = useFonts({
    OpenSans_400Regular: require('./assets/fonts/OpenSans_400Regular.ttf'),
    OpenSans_500Medium: require('./assets/fonts/OpenSans_500Medium.ttf'),
    OpenSans_600SemiBold: require('./assets/fonts/OpenSans_600SemiBold.ttf'),
    OpenSans_700Bold: require('./assets/fonts/OpenSans_700Bold.ttf'),
    OpenSans_800ExtraBold: require('./assets/fonts/OpenSans_800ExtraBold.ttf'),
  });

  useEffect(() => {
    void configureShareBase();
  }, []);

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.loading}>
        <View style={styles.loadingMark}>
          <ActivityIndicator color={COLORS.onPrimary} size="small" />
        </View>
        <AppText style={styles.loadingTitle}>SHOWSPACE ATELIER 3D</AppText>
        <AppText style={styles.loadingSubtitle}>Đang khởi tạo không gian của Ngô Minh Tú…</AppText>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ShowroomProvider>
          <LanguageProvider>
            <VoiceBootstrap />
            <ProductProvider>
              <ReceptionistProvider>
                <BookingProvider>
                  <StatusBar style="dark" />
                  <NavigationContainer theme={NAV_THEME}>
                    <AppNavigator />
                  </NavigationContainer>
                </BookingProvider>
              </ReceptionistProvider>
            </ProductProvider>
          </LanguageProvider>
        </ShowroomProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  loading: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  loadingMark: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  loadingTitle: {
    fontFamily: 'OpenSans_700Bold',
    fontSize: 15,
    letterSpacing: 1.4,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  loadingSubtitle: {
    marginTop: 6,
    fontFamily: 'OpenSans_400Regular',
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});

export default App;
