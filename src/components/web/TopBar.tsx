import { router, useGlobalSearchParams, usePathname } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { useLang, useMe, useStore } from '@/data/store';
import { CATS } from '@/data/cats';
import type { CategoryId } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { colors, fonts } from '@/theme';
import { Icon, type IconName } from '../Icon';
import { Logo } from '../Logo';
import { PinSheet, areaName } from '../PinSheet';
import { Txt } from '../ui';
import { PAGE, W } from './look';
import { useW } from './words';

const MAKER_LINKS: { href: string; label: Key; icon: IconName }[] = [
  { href: '/sell', label: 'tabToday', icon: 'today' },
  { href: '/sell/requests', label: 'tabRequests', icon: 'bell' },
  { href: '/sell/orders', label: 'tabOrders', icon: 'bag' },
  { href: '/chats', label: 'chat', icon: 'chat' },
  { href: '/sell/shop', label: 'tabShop', icon: 'store' },
];

/** Laptops and desktops: a shop-style header (PIN code, search, requests, chats) on every page. */
export function TopBar() {
  const path = usePathname();
  const { state } = useStore();
  const maker = state.session.mode === 'maker' && path !== '/welcome';
  return maker ? <MakerBar path={path} /> : <BuyerBar path={path} />;
}

function BuyerBar({ path }: { path: string }) {
  const { state, actions } = useStore();
  const { me, myShop } = useMe();
  const { lang, setLang } = useLang();
  const { t } = useT();
  const w = useW();
  const params = useGlobalSearchParams<{ q?: string; cat?: string }>();
  const [picking, setPicking] = useState(false);
  const cat = path === '/buy' && typeof params.cat === 'string' ? params.cat : 'all';
  const where = areaName(state.session.pincode, lang, t('pinSet'));
  const openReqs = me ? Object.values(state.requests).filter((r) => r.buyerId === me.id && r.status === 'open').length : 0;
  const toMaker = () => {
    actions.setMode('maker');
    router.replace(!me ? '/sign-in?next=/maker/setup' : myShop ? '/sell' : '/maker/setup');
  };

  return (
    <View style={{ backgroundColor: W.bg, borderBottomWidth: 1, borderColor: W.line }}>
      <View style={[PAGE, { height: 72, flexDirection: 'row', alignItems: 'center', gap: 20 }]}>
        <Pressable accessibilityRole="link" accessibilityLabel="aangan" onPress={() => router.push('/buy')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Logo size={32} wordmark={false} />
          <View>
            <Txt v="h3" style={{ fontFamily: fonts.logo, fontSize: 23, lineHeight: 24, letterSpacing: -0.5, color: W.green }}>aangan</Txt>
            <Txt v="small" color={W.muted} style={{ fontSize: 11, lineHeight: 14 }}>आँगन</Txt>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('yourNeighbourhood')}: ${where}`}
          onPress={() => setPicking(true)}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: hovered ? W.field : W.line, maxWidth: 220 })}
        >
          <Icon name="pin" size={18} color={W.green} />
          <View style={{ flexShrink: 1 }}>
            <Txt v="small" color={W.muted} style={{ fontSize: 11, lineHeight: 13 }}>{w('deliverNear')}</Txt>
            <Txt v="smallBold" numberOfLines={1} style={{ fontSize: 14, lineHeight: 18 }}>{state.session.pincode ? where : w('setPin')}</Txt>
          </View>
          <Icon name="chevronDown" size={14} color={W.muted} />
        </Pressable>

        <SearchBox key={path === '/buy' ? `buy:${params.q ?? ''}` : path} start={path === '/buy' && typeof params.q === 'string' ? params.q : ''} />

        <NavLink icon="pen" label={t('myRequests')} on={path.startsWith('/buy/requests') || path.startsWith('/request')} badge={openReqs} onPress={() => router.push('/buy/requests')} />
        <NavLink icon="chat" label={w('chats')} on={path.startsWith('/chat')} onPress={() => router.push('/chats')} />
        <NavLink icon="bag" label={t('tabOrders')} on={path.startsWith('/buy/orders') || path.startsWith('/order')} onPress={() => router.push('/buy/orders')} />
        {me ? (
          <Pressable accessibilityRole="link" accessibilityLabel={t('tabAccount')} onPress={() => router.push('/buy/account')} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: W.tint, alignItems: 'center', justifyContent: 'center' }}>
            <Txt v="smallBold" color={W.green}>{(me.name || '?').trim().charAt(0).toUpperCase()}</Txt>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => router.push('/sign-in')} style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({ height: 38, paddingHorizontal: 16, borderRadius: 8, justifyContent: 'center', backgroundColor: hovered ? W.greenDeep : W.green })}>
            <Txt v="smallBold" color="#FFFFFF">{t('signIn')}</Txt>
          </Pressable>
        )}
      </View>

      <View style={{ borderTopWidth: 1, borderColor: W.line }}>
        <View style={[PAGE, { height: 44, flexDirection: 'row', alignItems: 'stretch', gap: 24 }]}>
          {/* On narrower laptops (about 1024px) the categories scroll sideways inside their row, so the
              language switch and the maker link always stay on screen and the page never scrolls sideways. */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 24, alignItems: 'stretch' }}>
            <CatLink label={t('catAll')} on={path === '/buy' && cat === 'all'} onPress={() => router.push('/buy')} />
            {CATS.filter((c) => c !== 'other').map((c: CategoryId) => (
              <CatLink key={c} label={t(`cat_${c}` as Key)} on={cat === c} onPress={() => router.push({ pathname: '/buy', params: { cat: c } })} />
            ))}
            <CatLink label={w('bulkNav')} on={path === '/bulk'} onPress={() => router.push('/bulk')} />
          </ScrollView>
          <Pressable accessibilityRole="button" accessibilityLabel={lang === 'hi' ? 'Switch to English' : 'हिंदी में बदलें'} onPress={() => setLang(lang === 'hi' ? 'en' : 'hi')} style={{ justifyContent: 'center' }}>
            <Txt v="smallBold" color={W.muted}>{lang === 'hi' ? 'English' : 'हिंदी'}</Txt>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={toMaker} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Txt v="smallBold" color={W.green}>{myShop ? t('switchToMaker') : t('iMake')}</Txt>
            <Icon name="chevron" size={14} color={W.green} />
          </Pressable>
        </View>
      </View>
      <PinSheet visible={picking} onClose={() => setPicking(false)} />
    </View>
  );
}

function MakerBar({ path }: { path: string }) {
  const { actions } = useStore();
  const { me, myShop } = useMe();
  const { lang, setLang } = useLang();
  const { t, L } = useT();
  const w = useW();
  const active = (href: string) => (href === '/sell' ? path === '/sell' : path.startsWith(href) || (href === '/chats' && path.startsWith('/chat')));
  return (
    <View style={{ backgroundColor: W.green }}>
      <View style={[PAGE, { height: 64, flexDirection: 'row', alignItems: 'stretch', gap: 26 }]}>
        <Pressable accessibilityRole="link" accessibilityLabel="aangan" onPress={() => router.push('/sell')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Logo size={30} wordmark={false} tone="onEmerald" />
          <View>
            <Txt v="h3" color={W.cream} style={{ fontFamily: fonts.logo, fontSize: 22, lineHeight: 24, letterSpacing: -0.5 }}>aangan</Txt>
            <Txt v="small" color={W.mist} style={{ fontSize: 11, lineHeight: 14 }}>{w('makerDesk')}</Txt>
          </View>
        </Pressable>
        {MAKER_LINKS.map((l) => {
          const on = active(l.href);
          return (
            <Pressable key={l.href} accessibilityRole="link" accessibilityState={{ selected: on }} onPress={() => router.push(l.href as never)} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, borderBottomWidth: 2, borderColor: on ? W.saffron : 'transparent' }}>
              <Icon name={l.icon} size={17} color={on ? W.cream : W.mist} />
              <Txt v={on ? 'smallBold' : 'small'} color={on ? W.cream : W.mist}>{l.href === '/chats' ? w('chats') : t(l.label)}</Txt>
            </Pressable>
          );
        })}
        <View style={{ flex: 1 }} />
        {myShop && <Txt v="small" color={W.mist} style={{ alignSelf: 'center' }} numberOfLines={1}>{L(myShop.name)}</Txt>}
        <Pressable accessibilityRole="button" onPress={() => setLang(lang === 'hi' ? 'en' : 'hi')} style={{ justifyContent: 'center' }}>
          <Txt v="smallBold" color={W.mist}>{lang === 'hi' ? 'English' : 'हिंदी'}</Txt>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => { actions.setMode('buyer'); router.replace('/buy'); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt v="smallBold" color={W.cream}>{t('switchToBuyer')}</Txt>
        </Pressable>
        {me && (
          <Pressable accessibilityRole="link" accessibilityLabel={t('tabAccount')} onPress={() => router.push('/sell/account')} style={{ alignSelf: 'center', width: 34, height: 34, borderRadius: 17, backgroundColor: colors.saffronSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Txt v="smallBold" color={W.onSaffron}>{(me.name || '?').trim().charAt(0).toUpperCase()}</Txt>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function NavLink({ icon, label, on, badge, onPress }: { icon: IconName; label: string; on: boolean; badge?: number; onPress: () => void }) {
  // On narrow laptops only the icon shows, so the search box keeps its room.
  const roomy = useWindowDimensions().width >= 1200;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
        <>
          <Icon name={icon} size={18} color={on ? W.green : W.ink} />
          {roomy ? <Txt v={on ? 'smallBold' : 'small'} color={on ? W.green : W.ink} style={{ textDecorationLine: hovered ? 'underline' : 'none' }}>{label}</Txt> : null}
          {!!badge && (
            <View style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: W.saffron, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
              <Txt v="label" color={W.onSaffron} style={{ fontSize: 11, lineHeight: 13 }}>{badge}</Txt>
            </View>
          )}
        </>
      )}
    </Pressable>
  );
}

function CatLink({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityState={{ selected: on }} onPress={onPress} style={{ justifyContent: 'center', borderBottomWidth: 2, borderColor: on ? W.green : 'transparent' }}>
      {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
        <Txt v={on ? 'smallBold' : 'small'} color={on || hovered ? W.green : W.muted} style={{ fontSize: 14 }}>{label}</Txt>
      )}
    </Pressable>
  );
}

/** The search box. Remounts when the page changes, so it shows what was searched or starts empty. */
function SearchBox({ start }: { start: string }) {
  const { lang } = useLang();
  const { t } = useT();
  const w = useW();
  const [q, setQ] = useState(start);
  // Narrow laptops leave little room in the box, so the hint gets shorter rather than cut off.
  const roomy = useWindowDimensions().width >= 1200;
  const search = () => router.push({ pathname: '/buy', params: q.trim() ? { q: q.trim() } : {} });
  return (
    <View style={{ flex: 1, minWidth: 260, flexDirection: 'row', alignItems: 'center', height: 46, borderRadius: 8, borderWidth: 1.5, borderColor: W.green, overflow: 'hidden', backgroundColor: W.bg }}>
      <View style={{ paddingLeft: 14, paddingRight: 10, justifyContent: 'center' }}><Icon name="search" size={18} color={W.muted} /></View>
      <TextInput
        accessibilityLabel={t('searchNeed')}
        value={q}
        onChangeText={setQ}
        onSubmitEditing={search}
        returnKeyType="search"
        placeholder={w(roomy ? 'searchPh' : 'searchPhShort')}
        placeholderTextColor="#7D877F"
        style={{ flex: 1, minWidth: 0, height: 43, paddingVertical: 0, paddingRight: 12, fontSize: 15, lineHeight: 20, fontFamily: lang === 'hi' ? fonts.hindi : fonts.body, color: W.ink, outlineStyle: 'none', textOverflow: 'ellipsis' } as object}
      />
      <Pressable accessibilityRole="button" onPress={search} style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({ height: '100%', paddingHorizontal: 20, justifyContent: 'center', backgroundColor: hovered ? W.greenDeep : W.green })}>
        <Txt v="smallBold" color="#FFFFFF">{w('search')}</Txt>
      </Pressable>
    </View>
  );
}
