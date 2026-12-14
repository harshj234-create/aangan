import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, Notice, Row } from '@/components/ui';
import { completedCount, useStore } from '@/data/store';
import type { Shop } from '@/data/types';
import { useT } from '@/i18n';
import { planState } from '@/lib/plan';
import { useWide } from '@/lib/wide';
import { planPurchaseInApp } from '@/config/launch';

/** The maker's plan in one line, for the maker's own screens. Nothing for shops on the old terms or paid up. */
export function usePlanLine(shop: Shop | undefined) {
  const { t, locale } = useT();
  const { state } = useStore();
  if (!shop) return null;
  const st = planState(shop);
  const buy = planPurchaseInApp; // iPhone: status only, no buying (App Store 3.1.1)
  const date = (ms?: number) => (ms ? new Date(ms).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) : '');
  switch (st) {
    case 'free':
      return shop.freeUntil
        ? { st, tone: 'teal' as const, text: t(buy ? 'planFreeUntil' : 'planFreeUntilIos', { date: date(shop.freeUntil) }) }
        : { st, tone: 'teal' as const, text: t(buy ? 'planFreeCount' : 'planFreeCountIos', { n: Math.min(completedCount(state, shop.id), 2) }) };
    case 'grace':
      return { st, tone: 'amber' as const, text: t(buy ? 'planGrace' : 'planGraceIos', { date: date(shop.graceUntil) }) };
    case 'lapsed':
      return { st, tone: 'red' as const, text: t(buy ? 'planLapsed' : 'planLapsedIos') };
    case 'paid':
      return { st, tone: 'green' as const, text: t('subscribeActive', { date: shop.paidUntil && shop.paidUntil < 4e15 ? date(shop.paidUntil) : '…' }) };
    default:
      return null;
  }
}

/** Maker Today: where the shop stands, with the one button that matters. */
export function PlanNotice({ shop }: { shop: Shop }) {
  const { t } = useT();
  const wide = useWide();
  const line = usePlanLine(shop);
  if (!line || line.st === 'paid') return null;
  const urgent = line.st === 'grace' || line.st === 'lapsed';
  if (!planPurchaseInApp) return <Notice tone={line.tone} icon={line.st === 'lapsed' ? 'flag' : line.st === 'grace' ? 'clock' : 'info'} text={line.text} />;
  const btn = <Button label={urgent ? t('subscribeTitle') : t('planSee')} kind={urgent ? 'primary' : 'secondary'} small onPress={() => router.push('/subscribe')} />;
  const icon = line.st === 'lapsed' ? 'flag' : line.st === 'grace' ? 'clock' : 'info';
  return wide
    ? <Row gap={12}><View style={{ flex: 1 }}><Notice tone={line.tone} icon={icon} text={line.text} /></View>{btn}</Row>
    : <View style={{ gap: 8 }}><Notice tone={line.tone} icon={icon} text={line.text} />{btn}</View>;
}
