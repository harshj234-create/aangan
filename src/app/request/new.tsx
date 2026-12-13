import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View, Platform } from 'react-native';
import { Button, Chip, Field, Notice, Row, Screen, Txt } from '@/components/ui';
import { CATS, guessCategory } from '@/data/cats';
import { addDays, dayKey, useStore } from '@/data/store';
import type { CategoryId } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { colors } from '@/theme';
import { WebRequestNew } from '@/components/web/WebRequestNew';
import { useWide } from '@/lib/wide';

export default function NewRequest() {
  const { actions } = useStore();
  const { t, dateLabel } = useT();
  const [text, setText] = useState('');
  const [qty, setQty] = useState('');
  const [budget, setBudget] = useState('');
  const [cat, setCat] = useState<CategoryId>('other');
  const [picked, setPicked] = useState(false); // once the buyer taps a type, stop guessing
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => dayKey(addDays(i + 1))), []);
  const [date, setDate] = useState(days[2]);
  const [err, setErr] = useState('');
  const wide = useWide();
  if (wide) return <WebRequestNew />;

  const post = () => {
    if (text.trim().length < 4) return setErr(t('errReq'));
    const b = parseInt(budget.replace(/\D/g, ''), 10);
    const id = actions.postRequest({ text: text.trim(), qty: qty.trim() || undefined, date, budget: b > 0 ? b : undefined, category: cat });
    if (!id) return setErr(t('errReq'));
    router.replace(`/request/${id}`);
  };

  return (
    <Screen title={t('postRequest')} footer={<Button label={t('reqPost')} icon="send" onPress={post} />}>
      <Field label={t('reqWhat')} value={text} onChangeText={(v) => { setText(v); setErr(''); if (!picked) setCat(guessCategory(v) ?? 'other'); }} placeholder={t('reqWhatPh')} multiline error={err} hint={t('voiceTip')} />
      <View style={{ gap: 10 }}>
        <Txt v="smallBold">{t('reqCategory')}</Txt>
        <Row gap={8} wrap>{CATS.map((c) => <Chip key={c} label={t(`cat_${c}` as Key)} selected={cat === c} onPress={() => { setCat(c); setPicked(true); }} />)}</Row>
      </View>
      <Row gap={12}>
        <View style={{ flex: 1 }}><Field label={`${t('reqQty')} (${t('optional')})`} value={qty} onChangeText={(v) => setQty(v.replace(/\D/g, ''))} keyboardType="number-pad" /></View>
        <View style={{ flex: 1 }}><Field label={`${t('reqBudget')} (${t('optional')})`} value={budget} onChangeText={(v) => setBudget(v.replace(/\D/g, ''))} keyboardType="number-pad" /></View>
      </Row>
      <View style={{ gap: 10 }}>
        <Txt v="smallBold">{t('reqBy')}</Txt>
        <ScrollView horizontal showsHorizontalScrollIndicator={Platform.OS === 'web'} contentContainerStyle={{ gap: 8 }}>
          {days.map((d) => <Chip key={d} label={dateLabel(d)} selected={date === d} onPress={() => setDate(d)} />)}
        </ScrollView>
      </View>
      <Notice icon="shield" text={t('reqPrivacy')} />
      <Txt v="small" color={colors.inkMuted}> </Txt>
    </Screen>
  );
}
