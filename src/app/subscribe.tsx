import { goBack } from '@/lib/nav';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Notice, Screen, Txt } from '@/components/ui';
import { plansEnabled, requireMakerSubscription } from '@/config/launch';
import { startMakerSubscription } from '@/data/payments';
import { useMe, useStore } from '@/data/store';
import { isOnline } from '@/data/supabase';
import { useT } from '@/i18n';
import { colors } from '@/theme';

/** Maker platform subscription (Razorpay). Required online / production before taking orders. */
export default function Subscribe() {
  const { t } = useT();
  const { myShop } = useMe();
  const { actions } = useStore();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');

  if (!plansEnabled) return <Redirect href="/" />;

  const start = async () => {
    setBusy(true);
    setErr('');
    setNote('');
    if (!isOnline) {
      // Local pilot: simulate subscription so makers can continue testing.
      actions.markMyShopSubscribed(true);
      setBusy(false);
      setNote(t('subscribeDemoOk'));
      return;
    }
    const res = await startMakerSubscription();
    setBusy(false);
    if (!res.ok) return setErr(res.error === 'online_required' ? t('subscribeNeedOnline') : t('subscribeFail'));
    setNote(t('subscribeOpened'));
  };

  return (
    <Screen title={t('subscribeTitle')} footer={<Button label={t('subscribeCta')} onPress={start} busy={busy} />}>
      <Txt v="h2">{t('subscribeTitle')}</Txt>
      <Txt v="body" color={colors.inkMuted}>{t('subscribeBody')}</Txt>
      {requireMakerSubscription && <Notice tone="amber" text={t('subscribeRequired')} />}
      {!!myShop?.subscriptionActive && <Notice tone="green" icon="check" text={t('subscribeActive')} />}
      {!!err && <Txt v="small" color={colors.danger}>{err}</Txt>}
      {!!note && <Notice tone="green" text={note} />}
      <Button label={t('back')} kind="ghost" small onPress={() => goBack()} />
    </Screen>
  );
}
