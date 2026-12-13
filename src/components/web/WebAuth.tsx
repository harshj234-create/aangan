import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { tx, useStore } from '@/data/store';
import type { State } from '@/data/types';
import { useT } from '@/i18n';
import { LogoMark } from '../Icon';
import { Txt } from '../ui';
import { Note, PAGE, Photo, Quote, Serif, W } from './look';
import { useW } from './words';

function heroShop(state: State) {
  const photoOf = (id: string, own?: string) => own || Object.values(state.products).find((p) => p.shopId === id && p.photo)?.photo;
  const shop = Object.values(state.shops).find((s) => !s.suspended && photoOf(s.id, s.photo) && tx(s.story, 'en'));
  return shop ? { shop, photo: photoOf(shop.id, shop.photo) } : null;
}

/**
 * Laptop sign-in and account setup: a real maker's photo and words on the left, the form in a card on the right,
 * with the three steps shown so people know how short it is. Phones keep the app's own screens.
 */
export function AuthShell({ step, title, sub, children, action, below }: { step?: 1 | 2 | 3; title: string; sub?: string; children: ReactNode; action: ReactNode; below?: ReactNode }) {
  const { state } = useStore();
  const { L } = useT();
  const w = useW();
  const hero = heroShop(state);
  const steps = [w('authStep1'), w('authStep2'), w('authStep3')];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: W.bg }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <View style={[PAGE, { flexDirection: 'row', gap: 64, paddingTop: 48, paddingBottom: 64, alignItems: 'flex-start' }]}>
        {/* Left: why sign in, in a maker's own words. Stays put while a long form scrolls. */}
        <View style={{ flex: 6, gap: 22, position: 'sticky' as never, top: 24 }}>
          <Serif size={40}>{w('authTitle')}</Serif>
          <Txt v="body" color={W.muted} style={{ fontSize: 17, lineHeight: 26, maxWidth: 520 }}>{w('authSub')}</Txt>
          <View style={{ height: 380 }}>
            {hero ? (
              <>
                <Photo uri={hero.photo} cat={hero.shop.category} style={{ flex: 1 }} />
                <View style={{ position: 'absolute', left: 14, right: 14, bottom: 14, backgroundColor: 'rgba(255,255,255,0.96)', borderRadius: 10, padding: 16, gap: 6 }}>
                  <Quote text={L(hero.shop.story)} size={17} lines={3} />
                  <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{L(hero.shop.ownerName)} · {L(hero.shop.name)}, {L(hero.shop.area)}</Txt>
                </View>
              </>
            ) : (
              <View style={{ flex: 1, borderRadius: 12, backgroundColor: W.tint, alignItems: 'center', justifyContent: 'center' }}>
                <LogoMark size={150} wall={W.green} dot={W.saffron} />
              </View>
            )}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 8 }}>
            <Note icon="shield" text={w('numberHidden')} />
            <Note icon="check" text={w('payMakerUpi')} />
            <Note icon="check" text={w('freeBuyers')} />
          </View>
        </View>

        {/* Right: the form. */}
        <View style={{ flex: 5, maxWidth: 500, borderWidth: 1, borderColor: W.line, borderRadius: 14, padding: 32, gap: 20, backgroundColor: W.bg }}>
          {!!step && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {steps.map((s, i) => {
              const n = i + 1;
              const on = n === step;
              const done = n < step;
              return (
                <View key={s} style={{ flex: 1, gap: 6 }}>
                  <View style={{ height: 3, borderRadius: 2, backgroundColor: on || done ? W.green : W.line }} />
                  <Txt v={on ? 'smallBold' : 'small'} color={on ? W.green : W.muted} style={{ fontSize: 12 }}>{`${n}. ${s}`}</Txt>
                </View>
              );
            })}
          </View>
          )}
          <View style={{ gap: 6 }}>
            <Serif size={28}>{title}</Serif>
            {!!sub && <Txt v="body" color={W.muted}>{sub}</Txt>}
          </View>
          {children}
          <View>{action}</View>
          {below}
        </View>
      </View>
    </ScrollView>
  );
}
