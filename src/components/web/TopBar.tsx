import { router, usePathname } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useLang, useMe, useStore } from '@/data/store';
import { useT, type Key } from '@/i18n';
import { colors, fonts } from '@/theme';
import { Icon } from '../Icon';
import { Logo } from '../Logo';
import { Txt } from '../ui';

const BUYER: { href: string; label: Key }[] = [
  { href: '/buy', label: 'tabHome' },
  { href: '/buy/requests', label: 'tabRequests' },
  { href: '/buy/orders', label: 'tabOrders' },
];
const MAKER: { href: string; label: Key }[] = [
  { href: '/sell', label: 'tabToday' },
  { href: '/sell/orders', label: 'tabOrders' },
  { href: '/sell/requests', label: 'tabRequests' },
  { href: '/sell/shop', label: 'tabShop' },
];

/** Laptops and desktops: one bar across the top of every page, like any website. */
export function TopBar() {
  const path = usePathname();
  const { state, actions } = useStore();
  const { me, myShop } = useMe();
  const { lang, setLang } = useLang();
  const { t } = useT();
  const maker = state.session.mode === 'maker' && path !== '/welcome';
  const links = maker ? MAKER : BUYER;
  const home = maker ? '/sell' : '/buy';
  const active = (href: string) => (href === home ? path === href : path.startsWith(href));

  const switchMode = () => {
    if (maker) {
      actions.setMode('buyer');
      router.replace('/buy');
    } else {
      actions.setMode('maker');
      router.replace(!me ? '/sign-in?next=/maker/setup' : myShop ? '/sell' : '/maker/setup');
    }
  };

  return (
    <View style={{ backgroundColor: colors.ivory, borderBottomWidth: 1, borderColor: colors.line }}>
      <View style={{ width: '100%', maxWidth: 1200, alignSelf: 'center', paddingHorizontal: 32, height: 68, flexDirection: 'row', alignItems: 'center', gap: 36 }}>
        <Pressable accessibilityRole="link" accessibilityLabel="aangan" onPress={() => router.push(home)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Logo size={30} wordmark={false} />
          <Txt v="h3" style={{ fontFamily: fonts.logo, fontSize: 22, letterSpacing: -0.5 }}>aangan</Txt>
        </Pressable>

        <View accessibilityRole="navigation" style={{ flexDirection: 'row', alignItems: 'stretch', gap: 28, alignSelf: 'stretch' }}>
          {links.map((l) => {
            const on = active(l.href);
            return (
              <Pressable
                key={l.href}
                accessibilityRole="link"
                accessibilityState={{ selected: on }}
                onPress={() => router.push(l.href as never)}
                style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({
                  justifyContent: 'center', borderBottomWidth: 2, marginBottom: -1,
                  borderColor: on ? colors.emerald : 'transparent', opacity: on || hovered ? 1 : 0.72,
                })}
              >
                <Txt v={on ? 'bodyBold' : 'body'} color={on ? colors.emerald : colors.ink}>{t(l.label)}</Txt>
              </Pressable>
            );
          })}
        </View>

        <View style={{ flex: 1 }} />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={lang === 'hi' ? 'Switch to English' : 'हिंदी में बदलें'}
          onPress={() => setLang(lang === 'hi' ? 'en' : 'hi')}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({ paddingHorizontal: 10, height: 36, justifyContent: 'center', borderRadius: 8, backgroundColor: hovered ? colors.ivory2 : 'transparent' })}
        >
          <Txt v="smallBold" color={colors.emerald} style={{ lineHeight: 20 }}>{lang === 'hi' ? 'English' : 'हिंदी'}</Txt>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={switchMode}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({ paddingHorizontal: 12, height: 36, justifyContent: 'center', borderRadius: 8, backgroundColor: hovered ? colors.ivory2 : 'transparent' })}
        >
          <Txt v="smallBold" color={colors.ink}>{maker ? t('switchToBuyer') : myShop ? t('switchToMaker') : t('iMake')}</Txt>
        </Pressable>

        {me ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={t('tabAccount')}
            onPress={() => router.push(maker ? '/sell/account' : '/buy/account')}
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingLeft: 4, paddingRight: 12, borderRadius: 20, borderWidth: 1, borderColor: hovered ? colors.fieldLine : colors.line, backgroundColor: colors.panel })}
          >
            <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.emeraldTint, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="user" size={17} color={colors.emerald} />
            </View>
            <Txt v="smallBold" numberOfLines={1} style={{ maxWidth: 140 }}>{(me.name || t('tabAccount')).split(' ')[0]}</Txt>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/sign-in')}
            style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => ({ height: 40, paddingHorizontal: 18, borderRadius: 20, justifyContent: 'center', backgroundColor: hovered ? colors.emeraldDeep : colors.emerald, opacity: pressed ? 0.85 : 1 })}
          >
            <Txt v="smallBold" color={colors.ivory}>{t('signIn')}</Txt>
          </Pressable>
        )}
      </View>
    </View>
  );
}
