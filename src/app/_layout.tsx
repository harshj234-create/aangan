import {
  AnekDevanagari_400Regular,
  AnekDevanagari_500Medium,
  AnekDevanagari_600SemiBold,
} from '@expo-google-fonts/anek-devanagari';
import {
  Fraunces_400Regular,
  Fraunces_400Regular_Italic,
  Fraunces_500Medium,
} from '@expo-google-fonts/fraunces';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Sora_600SemiBold, Sora_700Bold, useFonts } from '@expo-google-fonts/sora';
import { TiroDevanagariHindi_400Regular } from '@expo-google-fonts/tiro-devanagari-hindi';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Intro } from '@/components/Intro';
import { StoreProvider, useStore, useStoreReady } from '@/data/store';
import { enableAppSwitcherPrivacy } from '@/security/screenGuard';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Fraunces_400Regular,
    Fraunces_400Regular_Italic,
    Fraunces_500Medium,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    AnekDevanagari_400Regular,
    AnekDevanagari_500Medium,
    AnekDevanagari_600SemiBold,
    TiroDevanagariHindi_400Regular,
    // Logo wordmark only
    Sora_600SemiBold,
    Sora_700Bold,
  });
  useEffect(() => enableAppSwitcherPrivacy(), []);
  return (
    <SafeAreaProvider>
      <StoreProvider>{fontsLoaded ? <Shell /> : null}</StoreProvider>
    </SafeAreaProvider>
  );
}

function Shell() {
  const ready = useStoreReady();
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  if (!ready) return null;
  return <App />;
}

function App() {
  const { state, actions } = useStore();
  // Owner's choice (19 Nov 2026): the full "Give and take" animation plays on every open.
  const [full, setFull] = useState(true);
  const [intro, setIntro] = useState(true);
  // "Play the welcome animation again" in Account sets introSeen back to false.
  useEffect(() => {
    if (!state.session.introSeen && !intro) {
      setFull(true);
      setIntro(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.session.introSeen]);
  return (
    <View style={{ flex: 1, backgroundColor: colors.ivory }}>
      <StatusBar style={intro ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.ivory } }} />
      {intro && (
        <Intro
          key={full ? 'full' : 'short'}
          full={full}
          onDone={() => {
            setIntro(false);
            if (full) actions.finishIntro();
          }}
        />
      )}
    </View>
  );
}
