import { Text, TouchableOpacity, View } from 'react-native';
import { useLang } from '@/data/store';
import { LANGUAGES } from '@/i18n/languages';
import { colors, fonts, hiLine, radius } from '@/theme';

/**
 * English / हिंदी for sign-in and Account.
 * TouchableOpacity + onPress so ScrollView does not swallow taps.
 */
export function LanguagePicker() {
  const { lang, setLang } = useLang();
  const size = 14;

  return (
    <View collapsable={false} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {LANGUAGES.map((item) => {
        const on = lang === item.code;
        const hi = item.code === 'hi';
        return (
          <TouchableOpacity
            key={item.code}
            accessibilityRole="button"
            accessibilityLabel={item.nameEn}
            accessibilityState={{ selected: on }}
            activeOpacity={0.7}
            onPress={() => setLang(item.code)}
            style={{
              minHeight: 44,
              minWidth: 96,
              paddingHorizontal: 18,
              paddingVertical: 8,
              borderRadius: radius.pill,
              borderWidth: 1,
              borderColor: on ? colors.emerald : colors.line,
              backgroundColor: on ? colors.emerald : colors.panel,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              pointerEvents="none"
              allowFontScaling
              style={{
                fontSize: size,
                lineHeight: hi ? hiLine(size) : 20,
                fontFamily: hi ? fonts.hindiBold : fonts.bodyBold,
                color: on ? colors.ivory : colors.ink,
              }}
            >
              {item.nameNative}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
