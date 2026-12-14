import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { usePlanLine } from '@/components/PlanNotice';
import { Button, Notice, Screen, SidePanel, SideSteps, Txt } from '@/components/ui';
import { planPurchaseInApp, subscriptionsLive } from '@/config/launch';
import { startMakerSubscription } from '@/data/payments';
import { useMe, useStore } from '@/data/store';
import { isOnline } from '@/data/supabase';
import { useT } from '@/i18n';
import { planState } from '@/lib/plan';
import { useWide } from '@/lib/wide';
import { colors } from '@/theme';

type Period = 'month' | 'year';

/** Maker subscription (Razorpay): ₹199 a month by default, or ₹1,999 a year. */
export default function Subscribe() {
  const { t } = useT();
  const { myShop } = useMe();
  const { actions } = useStore();
  const wide = useWide();
  const line = usePlanLine(myShop);
  const [period, setPeriod] = useState<Period>('month');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');

  // Shops on the old terms have nothing to pay for.
  // iPhone app never sells the plan (App Store 3.1.1); a deep link here goes home.
  if (!planPurchaseInApp || !myShop || planState(myShop) === 'legacy') return <Redirect href="/" />;
  const paid = planState(myShop) === 'paid';

  const start = async () => {
    setBusy(true);
    setErr('');
    setNote('');
    if (!isOnline) {
      // Demo: pretend checkout went through.
      actions.markMyShopSubscribed(true, period);
      setBusy(false);
      setNote(t('subscribeDemoOk'));
      return;
    }
    // Razorpay plans not set up yet: say so plainly instead of failing at checkout.
    if (!subscriptionsLive) { setBusy(false); return setNote(t('subscribeSoon')); }
    const res = await startMakerSubscription(period);
    setBusy(false);
    if (!res.ok) return setErr(res.error === 'online_required' ? t('subscribeNeedOnline') : t('subscribeFail'));
    setNote(t('subscribeOpened'));
  };

  const option = (p: Period, title: string, sub: string) => {
    const on = period === p;
    return (
      <Pressable key={p} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setPeriod(p)}
        style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', padding: 16, borderRadius: wide ? 10 : 14, borderWidth: on ? 2 : 1, borderColor: on ? colors.emerald : '#D5DCD8', backgroundColor: '#fff' }}>
        <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: on ? colors.emerald : colors.inkMuted, alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>
          {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.emerald }} />}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt v="h3">{title}</Txt>
          <Txt v="small" color={colors.inkMuted}>{sub}</Txt>
        </View>
      </Pressable>
    );
  };

  const price = period === 'year' ? t('planYear') : t('planMonth');
  const cta = paid ? null : <Button label={t('subscribeCta', { price })} onPress={start} busy={busy} />;
  const how = <SideSteps items={[t('planHow1'), t('planHow2'), t('planHow3')]} />;

  return (
    <Screen
      title={t('subscribeTitle')}
      footer={cta ?? undefined}
      aside={wide ? (
        <>
          <SidePanel title={t('planHow')} tone="soft">{how}</SidePanel>
          <SidePanel tone="soft"><Txt v="small" style={{ fontSize: 14, lineHeight: 21 }}>{t('planBulk')}</Txt></SidePanel>
        </>
      ) : undefined}>
      {!!line && <Notice tone={line.tone} icon={line.st === 'paid' ? 'check' : line.st === 'lapsed' ? 'flag' : 'info'} text={line.text} />}
      <Txt v="body" color={colors.inkMuted}>{t('subscribeBody')}</Txt>
      {!paid && (
        <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
          {option('month', t('planMonth'), t('planMonthSub'))}
          {option('year', t('planYear'), t('planYearSub'))}
        </View>
      )}
      {!!err && <Txt v="small" color={colors.danger}>{err}</Txt>}
      {!!note && <Notice tone="green" text={note} />}
      {!wide && (
        <>
          <Txt v="h3">{t('planHow')}</Txt>
          {how}
          <Txt v="small" color={colors.inkMuted}>{t('planBulk')}</Txt>
        </>
      )}
    </Screen>
  );
}
