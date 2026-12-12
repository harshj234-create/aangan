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
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Intro } from '@/components/Intro';
import { StoreProvider, useMe, useStore, useStoreReady } from '@/data/store';
import { MAKER, PRIVATE } from '@/lib/nav';
import { enableAppSwitcherPrivacy } from '@/security/screenGuard';
import { TopBar } from '@/components/web/TopBar';
import { useWide } from '@/lib/wide';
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

const HOME_PATHS = new Set(['/', '/buy', '/sell', '/welcome']);

function App() {
  const { state, actions } = useStore();
  // The full "Give and take" courtyard animation plays when the app opens to its home screens.
  // Opened from a link (a shared shop, an order) it plays the short logo reveal, so the page comes quickly.
  // On the web it plays once per browser tab, not on every reload.
  const path = usePathname();
  const [intro, setIntro] = useState<'full' | 'short' | null>(() => {
    if (Platform.OS === 'web') {
      try {
        if (window.sessionStorage.getItem('aangan-intro')) return null;
        window.sessionStorage.setItem('aangan-intro', '1');
      } catch {}
    }
    return HOME_PATHS.has(path) ? 'full' : 'short';
  });
  useEffect(() => {
    if (!state.session.introSeen) setIntro('full');
  }, [state.session.introSeen]);
  useAccountGuard();
  // On laptops a single screen sits in a reading column; the buyer and maker homes get room for the side menu.
  const wide = useWide();
  // Laptops: every screen spans the page; Screen and the web pages line their content up with the top bar.
  const column = null;
  const shell = null;
  return (
    <View style={{ flex: 1, backgroundColor: colors.ivory }}>
      <StatusBar style={intro ? 'light' : 'dark'} />
      {wide && <TopBar />}
      <Stack screenOptions={{ headerShown: false, contentStyle: [{ backgroundColor: colors.ivory }, column], animation: 'ios_from_right', gestureEnabled: true, fullScreenGestureEnabled: true }}>
        <Stack.Screen name="sign-in" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="buy" options={{ contentStyle: [{ backgroundColor: colors.ivory }, shell] }} />
        <Stack.Screen name="sell" options={{ contentStyle: [{ backgroundColor: colors.ivory }, shell] }} />
        <Stack.Screen name="shop/[id]" options={{ contentStyle: [{ backgroundColor: colors.ivory }, shell] }} />
      </Stack>
      {intro && (
        <Intro
          key={intro}
          full={intro === 'full'}
          onDone={() => {
            setIntro(null);
            if (!state.session.introSeen) actions.finishIntro();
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
