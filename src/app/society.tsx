import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ShopRow } from '@/components/shop';
import { PinSheet, pinLabel } from '@/components/PinSheet';
import { Button, Empty, Grid, Screen, SectionLabel, Txt } from '@/components/ui';
import { useMe, useStore } from '@/data/store';
import { launchArea, nearRank } from '@/lib/pincode';
import { useT } from '@/i18n';
import { colors } from '@/theme';
import { planLapsed } from '@/lib/plan';

export default function SocietyPage() {
  const { state } = useStore();
  const { me } = useMe();
  const { t, lang } = useT();
  const pin = state.session.pincode;
  const cluster = (pin && launchArea(pin)) || state.session.cluster || '';
  const [picking, setPicking] = useState(false);
  const where = pinLabel(pin, lang, t('pinSet'));

  const featuredIds = useMemo(() => {
    const match = (state.societies || []).filter((s) => s.cluster === cluster);
    const ids = new Set<string>();
    for (const s of match) for (const id of s.featuredShopIds) ids.add(id);
    return ids;
  }, [state.societies, cluster]);

  const shops = Object.values(state.shops).filter((s) => {
    if (s.ownerId === me?.id || s.suspended || s.level === 'none' || planLapsed(s)) return false;
    return !pin || nearRank(pin, s.pincode) <= 2;
  }).sort((a, b) => (pin ? nearRank(pin, a.pincode) - nearRank(pin, b.pincode) : 0));

  const featured = shops.filter((s) => featuredIds.has(s.id));
  const rest = shops.filter((s) => !featuredIds.has(s.id));
  const ordered = [...featured, ...rest];

  return (
    <Screen title={t('societyTitle')} layout="full">
      <Button label={where} icon="pin" kind="secondary" small onPress={() => setPicking(true)} />
      <Txt v="body" color={colors.inkMuted}>{t('societySub', { area: where })}</Txt>
      {featured.length > 0 && <SectionLabel label={t('societyFeatured')} />}
      {ordered.length ? <Grid cols={2}>{ordered.map((s) => <ShopRow key={s.id} shop={s} />)}</Grid> : (
        <Empty icon="pin" text={t('noResults')} action={<Button label={t('postRequest')} small onPress={() => router.push('/request/new')} />} />
      )}
      <Button label={t('bulkShort')} kind="secondary" onPress={() => router.push('/bulk')} />
      <PinSheet visible={picking} onClose={() => setPicking(false)} />
    </Screen>
  );
}
