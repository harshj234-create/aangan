import { goBack } from '@/lib/nav';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, NotFound, Field, Notice, Row, Screen, Stars, Txt } from '@/components/ui';
import { canRate, canSeeOrder, sellsFood, useMe, useStore, realId } from '@/data/store';
import { useT, type Key } from '@/i18n';
import { colors } from '@/theme';

export default function Rate() {
  const { id: linkId } = useLocalSearchParams<{ id: string }>();
  const id = realId(linkId);
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, L } = useT();
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const o = state.orders[id];
  const shop = o ? state.shops[o.shopId] : undefined;

  if (!o || !me || !shop || !canSeeOrder(state, id, me.id) || !canRate(o)) {
    return <Screen title={t('rateTitle')}><NotFound icon="star" /></Screen>;
  }

  const isMaker = shop.ownerId === me.id;
  const options = isMaker ? ['onTime', 'clear', 'polite'] : [sellsFood(shop) ? 'taste' : 'quality', 'onTime', 'packing', 'asShown'];

  const submit = () => {
    if (busy) return;
    if (!stars) return setErr(t('errStars'));
    setBusy(true);
    actions.submitReview(o.id, { stars, tags, comment: comment.trim() || undefined });
    goBack();
  };

  return (
    <Screen title={isMaker ? state.users[o.buyerId]?.name : L(shop.name)} footer={<Button label={t('submit')} onPress={submit} disabled={busy} />}>
      <Txt v="h1">{isMaker ? t('rateBuyerTitle') : t('rateTitle')}</Txt>
      <View style={{ alignItems: 'center', paddingVertical: 8, gap: 8 }}>
        <Stars value={stars} size={40} onChange={(n) => { setStars(n); setErr(''); }} />
        <Txt v="bodyBold" color={colors.inkMuted} style={{ minHeight: 22 }}>{stars ? t('starWords').split(',')[stars - 1] : ''}</Txt>
        {!!err && <Txt v="small" color={colors.danger}>{err}</Txt>}
      </View>
      {stars >= 3 && <Txt v="h3">{t('wentWell')}</Txt>}
      {stars >= 3 && <Row gap={8} wrap>
        {options.map((o2) => (
          <Chip key={o2} label={t(`tag_${o2}` as Key)} selected={tags.includes(o2)} onPress={() => setTags(tags.includes(o2) ? tags.filter((x) => x !== o2) : [...tags, o2])} />
        ))}
      </Row>}
      {!isMaker && <Field label={`${t('commentPh')} (${t('optional')})`} value={comment} onChangeText={setComment} multiline />}
      <Notice text={t('rateNote')} icon="shield" />
    </Screen>
  );
}
