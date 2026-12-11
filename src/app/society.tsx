import { router } from 'expo-router';
import { useMemo } from 'react';
import { ShopRow } from '@/components/shop';
import { Button, Chip, Empty, Row, Screen, SectionLabel, Txt } from '@/components/ui';
import { LAUNCH_AREAS } from '@/config/launch';
import { tx, useMe, useStore } from '@/data/store';
import { useT } from '@/i18n';
import { colors } from '@/theme';

export default function SocietyPage() {
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, lang } = useT();
  const cluster = state.session.cluster || 'Indirapuram';

  const featuredIds = useMemo(() => {
    const match = (state.societies || []).filter((s) => s.cluster === cluster);
    const ids = new Set<string>();
    for (const s of match) for (const id of s.featuredShopIds) ids.add(id);
    return ids;
  }, [state.societies, cluster]);

  const shops = Object.values(state.shops).filter((s) => {
    if (s.ownerId === me?.id || s.suspended || s.level === 'none') return false;
    return tx(s.area, 'en') === cluster;
  });

  const featured = shops.filter((s) => featuredIds.has(s.id));
  const rest = shops.filter((s) => !featuredIds.has(s.id));
  const ordered = [...featured, ...rest];

  return (
    <Screen title={t('societyTitle')}>
      <Row gap={8} wrap>
        {LAUNCH_AREAS.map((a) => (
          <Chip key={a.en} label={lang === 'hi' ? a.hi : a.en} selected={cluster === a.en} onPress={() => actions.setCluster(a.en)} />
        ))}
      </Row>
      <Txt v="body" color={colors.inkMuted}>{t('societySub', { area: cluster })}</Txt>
      {featured.length > 0 && <SectionLabel label={t('societyFeatured')} />}
      {ordered.length ? ordered.map((s) => <ShopRow key={s.id} shop={s} />) : (
        <Empty icon="pin" text={t('noResults')} action={<Button label={t('postRequest')} small onPress={() => router.push('/request/new')} />} />
      )}
      <Button label={t('bulkShort')} kind="secondary" onPress={() => router.push('/bulk')} />
    </Screen>
  );
}
