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
import { router, Stack, useGlobalSearchParams, usePathname, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Intro } from '@/components/Intro';
import { StoreProvider, useMe, useStore, useStoreReady } from '@/data/store';
import { MAKER, PRIVATE } from '@/lib/nav';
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
  // The full "Give and take" animation plays on the first open only (and from Account → play again).
  // Later opens go straight from the splash screen into the app, as Apple's guidelines ask.
  const [intro, setIntro] = useState(!state.session.introSeen);
  useEffect(() => {
    if (!state.session.introSeen) setIntro(true);
  }, [state.session.introSeen]);
  useAccountGuard();
  return (
    <View style={{ flex: 1, backgroundColor: colors.ivory }}>
      <StatusBar style={intro ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.ivory }, animation: 'ios_from_right', gestureEnabled: true, fullScreenGestureEnabled: true }}>
        <Stack.Screen name="sign-in" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack>
      {intro && (
        <Intro
          full
          onDone={() => {
            setIntro(false);
            actions.finishIntro();
          }}
        />
      )}
    </View>
  );
}

/** Visitors can browse; screens that need an account send them to sign-in and back again after. */
function useAccountGuard() {
  const { me } = useMe();
  const [first] = useSegments();
  const path = usePathname();
  const params = useGlobalSearchParams();
  useEffect(() => {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    const next = path + (query ? '?' + query : '');
    if (!me && first && PRIVATE.has(first)) {
      router.replace({ pathname: '/sign-in', params: { next, mode: MAKER.has(first) ? 'maker' : 'buyer' } });
    } else if (me && !me.name && first !== 'about-you' && first !== 'legal') {
      router.replace({ pathname: '/about-you', params: { next } });
    }
  }, [me, first, path, params]);
}
