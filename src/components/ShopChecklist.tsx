import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Card, Txt } from '@/components/ui';
import { sellsFood, useStore } from '@/data/store';
import type { Shop } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { colors, radius } from '@/theme';

// One list from "shop opened" to "first order", in place of separate notices.
// Opening the shop already counts as step 1, so a new maker never starts at zero.

type Step = { key: Key; sub?: Key; done: boolean; wait?: boolean; go?: string };

export function shopSteps(shop: Shop, products: number, orders: number): Step[] {
  const sent = shop.level === 'pending' || shop.level === 'verified';
  const steps: Step[] = [
    { key: 'ckOpened', done: true },
    { key: 'ckProduct', sub: 'ckProductSub', done: products > 0, go: '/maker/product' },
    { key: 'ckChecks', sub: 'ckChecksSub', done: sent, go: '/maker/verify' },
    { key: 'ckApproved', sub: 'ckApprovedSub', done: shop.level === 'verified', wait: true },
  ];
  if (sellsFood(shop)) steps.push({ key: 'ckFssai', sub: 'ckFssaiSub', done: !!shop.fssai, go: '/maker/settings' });
  steps.push({ key: 'ckFirst', sub: 'ckFirstSub', done: orders > 0, go: '/maker/share' });
  return steps;
}

export function ShopChecklist({ shop }: { shop: Shop }) {
  const { state } = useStore();
  const { t } = useT();
  const products = Object.values(state.products).filter((p) => p.shopId === shop.id).length;
  const orders = Object.values(state.orders).filter((o) => o.shopId === shop.id).length;
  const steps = shopSteps(shop, products, orders);
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;
  const next = steps.findIndex((s) => !s.done);

  return (
    <Card style={{ gap: 14 }}>
      <View style={{ gap: 4 }}>
        <Txt v="h3">{t('ckTitle')}</Txt>
        <Txt v="small" color={colors.inkMuted}>{t('ckCount', { n: done, m: steps.length })}</Txt>
      </View>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: steps.length, now: done }} style={{ flexDirection: 'row', gap: 4 }}>
        {steps.map((s, i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: s.done ? colors.emerald : colors.line }} />)}
      </View>
      <View>
        {steps.map((s, i) => {
          const isNext = i === next;
          const waiting = isNext && s.wait;
          const tap = !s.done && !s.wait && s.go;
          const body = (
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 10, minHeight: 48 }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, marginTop: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: s.done ? colors.emerald : 'transparent', borderWidth: s.done ? 0 : 2, borderColor: isNext ? colors.saffron : colors.line }}>
                {s.done && <Icon name="check" size={14} color={colors.ivory} strokeWidth={3} />}
                {waiting && <Icon name="clock" size={13} color={colors.saffronInk} />}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt v={isNext ? 'bodyBold' : 'body'} color={s.done ? colors.inkMuted : colors.ink} style={s.done ? { textDecorationLine: 'line-through' } : undefined}>{t(s.key)}</Txt>
                {isNext && !!s.sub && <Txt v="small" color={colors.inkMuted}>{t(s.sub)}</Txt>}
              </View>
              {tap && <Icon name="chevron" size={18} color={isNext ? colors.emerald : colors.inkMuted} />}
            </View>
          );
          return tap ? (
            <Pressable key={s.key} accessibilityRole="button" onPress={() => router.push(s.go as never)} style={({ pressed }) => [{ borderRadius: radius.sm }, pressed && { opacity: 0.6 }]}>{body}</Pressable>
          ) : <View key={s.key}>{body}</View>;
        })}
      </View>
    </Card>
  );
}
