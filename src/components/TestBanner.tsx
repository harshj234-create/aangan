import { Linking, Platform, Pressable, Text, View } from 'react-native';
import { testSite } from '@/config/launch';
import { useStore } from '@/data/store';

const FEEDBACK = process.env.EXPO_PUBLIC_TEST_FEEDBACK_URL || '';

/** A thin strip on every screen of the test version, so no tester mistakes it for the real app. */
export function TestBanner() {
  const { state } = useStore();
  if (!testSite || Platform.OS !== 'web') return null;
  const hi = state?.session.lang === 'hi';
  return (
    <View style={{ backgroundColor: '#2B2118', paddingVertical: 6, paddingHorizontal: 12, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 10 }}>
      <Text style={{ color: '#F6EBDD', fontSize: 13 }}>
        {hi
          ? 'टेस्ट वर्ज़न: यहाँ कुछ भी असली नहीं है। कोई भी नंबर डालें, कोड 123456। असली आधार/PAN/बैंक नंबर न डालें।'
          : 'Test version: nothing here is real. Sign in with any number, code 123456. Don’t type your real Aadhaar, PAN or bank number.'}
      </Text>
      {!!FEEDBACK && (
        <Pressable onPress={() => Linking.openURL(FEEDBACK)} accessibilityRole="link">
          <Text style={{ color: '#F2B35B', fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' }}>{hi ? 'गड़बड़ी बताएँ' : 'Report a problem'}</Text>
        </Pressable>
      )}
    </View>
  );
}
