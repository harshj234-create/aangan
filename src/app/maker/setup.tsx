import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Button, Card, Chip, Field, FieldRow, Notice, Row, Screen, Txt } from '@/components/ui';
import { CATS } from '@/data/cats';
import { FOOD, useMe, useStore } from '@/data/store';
import type { CategoryId } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { isPincode, placeOf } from '@/lib/pincode';
import { useWide } from '@/lib/wide';
import { planPurchaseInApp } from '@/config/launch';
import { PLAN } from '@/lib/plan';
import { colors } from '@/theme';

export default function MakerSetup() {
  const { actions } = useStore();
  const { me, myShop } = useMe();
  const { t } = useT();
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState(me?.name ?? '');
  const [area, setArea] = useState(me?.area ?? '');
  const [pin, setPin] = useState(me?.pincode ?? '');
  const [cat, setCat] = useState<CategoryId>('cakes');
  const [story, setStory] = useState('');
  // The three maker promises, plus (web and Android) agreeing to the plan before the shop opens.
  const [rules, setRules] = useState(planPurchaseInApp ? [false, false, false, false] : [false, false, false]);
  const [err, setErr] = useState<Record<string, string>>({});
  const wide = useWide();

  if (myShop) return <Redirect href="/sell" />;

  const create = () => {
    const e: Record<string, string> = {};
    if (!ownerName.trim()) e.owner = t('errName');
    if (!area.trim()) e.area = t('errArea');
    if (!isPincode(pin)) e.pin = t('pinBad');
    if (!rules.every(Boolean)) e.rule = t('errRule');
    setErr(e);
    if (Object.keys(e).length) return;
    actions.createShop({ shopName: shopName.trim(), ownerName: ownerName.trim(), area: area.trim(), category: cat, story: story.trim(), pincode: pin, city: placeOf(pin) });
    actions.setMode('maker');
    router.replace('/maker/verify?first=1');
  };

  const rulesCard = (
      <Card>
        <Txt v="h3">{t('makerRule')}</Txt>
        {(planPurchaseInApp ? (['rule1', 'rule2', 'rule3', 'planAgree'] as const) : (['rule1', 'rule2', 'rule3'] as const)).map((k, i) => (
          <Pressable key={k} accessibilityRole="checkbox" accessibilityState={{ checked: rules[i] }} aria-checked={rules[i]} onPress={() => { const r = [...rules]; r[i] = !r[i]; setRules(r); setErr({ ...err, rule: '' }); }} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 48 }}>
            <View style={{ width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: rules[i] ? colors.emerald : colors.inkMuted, backgroundColor: rules[i] ? colors.emerald : colors.ivory, alignItems: 'center', justifyContent: 'center' }}>
              {rules[i] && <Icon name="check" size={16} color={colors.ivory} strokeWidth={3} />}
            </View>
            <Txt v={wide ? 'small' : 'body'} style={{ flex: 1 }}>{k === 'planAgree' ? t(k, { orders: PLAN.freeOrders, days: PLAN.freeDays, month: PLAN.month, year: PLAN.year.toLocaleString('en-IN'), grace: PLAN.graceDays }) : t(k)}</Txt>
          </Pressable>
        ))}
      </Card>
  );

  return (
    <Screen
      title={t('setupTitle')}
      footer={<>{!!err.rule && <Txt v="small" color={colors.danger}>{err.rule}</Txt>}<Button label={t('createShop')} onPress={create} /></>}
      // Laptops: the three promises and Open my shop on the right, the shop details on the left.
      aside={wide ? rulesCard : undefined}
    >
      <Txt v="body" color={colors.inkMuted}>{t('setupSub')}</Txt>
      <FieldRow>
        <Field label={t('ownerName')} value={ownerName} onChangeText={setOwnerName} error={err.owner} autoComplete="name" />
        <Field label={`${t('shopName')} (${t('optional')})`} value={shopName} onChangeText={setShopName} placeholder={t('shopNamePh')} />
      </FieldRow>
      <FieldRow>
      <Field label={t('yourArea')} value={area} onChangeText={setArea} placeholder={t('areaPh')} error={err.area} />
      <Field label={t('shopPin')} value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, '').slice(0, 6))} placeholder={t('pinPh')} keyboardType="number-pad" inputMode="numeric" maxLength={6} autoComplete="postal-code" textContentType="postalCode" hint={t('shopPinHint')} error={err.pin} />
      </FieldRow>
      <View style={{ gap: 10 }}>
        <Txt v="smallBold">{t('whatMake')}</Txt>
        <Row gap={8} wrap>{CATS.map((c) => <Chip key={c} label={t(`cat_${c}` as Key)} selected={cat === c} onPress={() => setCat(c)} />)}</Row>
      </View>
      {FOOD.includes(cat) && <Notice tone="amber" text={t('fssaiNote')} />}
      <Field label={`${t('story')} (${t('optional')})`} value={story} onChangeText={setStory} placeholder={t('storyPh')} hint={t('voiceTip')} />

      {!wide && rulesCard}
    </Screen>
  );
}
