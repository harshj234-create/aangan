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
import * as Font from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Intro } from '@/components/Intro';
import { StoreProvider, useLang, useMe, useStore, useStoreReady } from '@/data/store';
import { MAKER, PRIVATE } from '@/lib/nav';
import { enableAppSwitcherPrivacy } from '@/security/screenGuard';
import { TopBar } from '@/components/web/TopBar';
import { TestBanner } from '@/components/TestBanner';
import { useWide } from '@/lib/wide';
import { withSentry } from '@/lib/sentry';
import { useWebMeta } from '@/lib/webMeta';
import { colors } from '@/theme';

const HINDI_FONTS = { AnekDevanagari_400Regular, AnekDevanagari_500Medium, AnekDevanagari_600SemiBold, TiroDevanagariHindi_400Regular };

SplashScreen.preventAutoHideAsync().catch(() => {});

export default withSentry(RootLayout);

function RootLayout() {
  // Latin fonts first: the page waits for these (about 300 KB on the web).
  const [latinLoaded] = useFonts({
    Fraunces_400Regular,
    Fraunces_400Regular_Italic,
    Fraunces_500Medium,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    // Logo wordmark only
    Sora_600SemiBold,
    Sora_700Bold,
  });
  // Hindi fonts (about 620 KB). On phones they come with the app, so we wait for them. On the web they start
  // only after the page is up, so they don't slow it down: Hindi shows in the browser's own Devanagari font
  // for a moment, then switches.
  const [hindiLoaded, setHindiLoaded] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web' && !latinLoaded) return;
    Font.loadAsync(HINDI_FONTS).then(() => setHindiLoaded(true), () => setHindiLoaded(true));
  }, [latinLoaded]);
  const fontsLoaded = latinLoaded && (Platform.OS === 'web' || hindiLoaded);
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
  const { lang } = useLang();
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
    // Web visitors get the short logo reveal (1 s) instead of the full 3 s animation, so the page comes sooner.
    return HOME_PATHS.has(path) && Platform.OS !== 'web' ? 'full' : 'short';
  });
  useEffect(() => {
    if (!state.session.introSeen) setIntro(Platform.OS === 'web' ? 'short' : 'full');
  }, [state.session.introSeen]);
  useAccountGuard();
  useWebMeta(path, lang);
  // On laptops a single screen sits in a reading column; the buyer and maker homes get room for the side menu.
  const wide = useWide();
  // Laptops: every screen spans the page; Screen and the web pages line their content up with the top bar.
  const column = null;
  const shell = null;
  return (
    <View style={{ flex: 1, backgroundColor: wide ? '#FFFFFF' : colors.ivory }}>
      <StatusBar style={intro ? 'light' : 'dark'} />
      <TestBanner />
      {wide && <TopBar />}
      <View role="main" style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false, contentStyle: [{ backgroundColor: wide ? '#FFFFFF' : colors.ivory }, column], animation: 'ios_from_right', gestureEnabled: true, fullScreenGestureEnabled: true }}>
        <Stack.Screen name="sign-in" options={wide ? { animation: 'none' } : { presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="buy" options={{ contentStyle: [{ backgroundColor: colors.ivory }, shell] }} />
        <Stack.Screen name="sell" options={{ contentStyle: [{ backgroundColor: colors.ivory }, shell] }} />
        <Stack.Screen name="shop/[id]" options={{ contentStyle: [{ backgroundColor: colors.ivory }, shell] }} />
      </Stack>
      </View>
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
