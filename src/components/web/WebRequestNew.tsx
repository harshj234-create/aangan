import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { CATS, guessCategory, requestFitsShop } from '@/data/cats';
import { addDays, dayKey, useMe, useStore } from '@/data/store';
import type { CategoryId } from '@/data/types';
import { nearRank } from '@/lib/pincode';
import { useT, type Key } from '@/i18n';
import { fonts } from '@/theme';
import { Icon } from '../Icon';
import { areaName } from '../PinSheet';
import { Avatar, Txt } from '../ui';
import { Btn, FieldLabel, Label, Note, PAGE, Pill, Serif, Tag, W, inputStyle } from './look';
import { useW } from './words';
import { priceTyping } from '@/lib/money';
import { planLapsed } from '@/lib/plan';

/** Laptop "post a request": the form on the left, what makers will see on the right. No address, no payment. */
export function WebRequestNew() {
  const params = useLocalSearchParams<{ text?: string; cat?: string }>();
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, L, lang, dateLabel, money } = useT();
  const w = useW();
  const startCat = typeof params.cat === 'string' && (CATS as string[]).includes(params.cat) ? (params.cat as CategoryId) : undefined;
  const startText = typeof params.text === 'string' ? params.text : '';
  const [text, setText] = useState(startText);
  const [cat, setCat] = useState<CategoryId>(startCat ?? guessCategory(startText) ?? 'other');
  const [picked, setPicked] = useState(!!startCat);
  const [qty, setQty] = useState('');
  const [budget, setBudget] = useState('');
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => dayKey(addDays(i + 1))), []);
  const [date, setDate] = useState(days[2]);
  const [err, setErr] = useState('');
  const pin = state.session.pincode;

  const who = Object.values(state.shops).filter((s) => !s.suspended && !planLapsed(s) && s.level !== 'none' && s.ownerId !== me?.id && requestFitsShop(cat, s.category) && (!pin || nearRank(pin, s.pincode) < 9));
  const b = parseInt(budget.replace(/\D/g, ''), 10);

  const post = () => {
    if (text.trim().length < 4) return setErr(t('errReq'));
    const id = actions.postRequest({ text: text.trim(), qty: qty.trim() || undefined, date, budget: b > 0 ? b : undefined, category: cat });
    if (!id) return setErr(t('errReq'));
    router.replace(`/request/${id}`);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: W.bg }}>
      <View style={[PAGE, { flexDirection: 'row', gap: 56, paddingTop: 34, paddingBottom: 70, alignItems: 'flex-start' }]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Label>{w('newRequest')}</Label>
          <Serif size={40} style={{ marginTop: 10 }}>{w('newRequestTitle')}</Serif>
          <Txt v="body" color={W.muted} style={{ marginTop: 6, marginBottom: 22 }}>{w('newRequestSub')}</Txt>

          <Block n="01" title={w('qWhat')} sub={w('qWhatSub')}>
            <TextInput
              accessibilityLabel={w('qWhat')}
              value={text}
              onChangeText={(v) => { setText(v); setErr(''); if (!picked) setCat(guessCategory(v) ?? 'other'); }}
              placeholder={t('reqWhatPh')}
              placeholderTextColor="#8A938D"
              multiline
              style={[inputStyle, { minHeight: 100, fontSize: 17, lineHeight: 25, borderRadius: 10, padding: 14, fontFamily: lang === 'hi' ? fonts.hindi : fonts.body }] as never}
            />
            {!!err && <Txt v="small" color="#B42318">{err}</Txt>}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
              {CATS.map((c) => <Pill key={c} label={t(`cat_${c}` as Key)} on={cat === c} onPress={() => { setCat(c); setPicked(true); }} />)}
            </View>
            {!picked && cat !== 'other' && <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{w('guessedCat')}</Txt>}
          </Block>

          <Block n="02" title={w('qWhen')}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {days.map((d) => <Pill key={d} label={dateLabel(d)} on={date === d} onPress={() => setDate(d)} />)}
            </View>
          </Block>

          <Block n="03" title={w('qHowMuch')} sub={w('qHowMuchSub')}>
            <View style={{ flexDirection: 'row', gap: 12, maxWidth: 520 }}>
              <View style={{ flex: 1 }}>
                <FieldLabel>{`${t('reqQty')} (${t('optional')})`}</FieldLabel>
                <TextInput accessibilityLabel={t('reqQty')} value={qty} onChangeText={(v) => setQty(v.replace(/\D/g, ''))} keyboardType="number-pad" style={inputStyle as never} />
              </View>
              <View style={{ flex: 1 }}>
                <FieldLabel>{`${t('reqBudget')} (${t('optional')})`}</FieldLabel>
                <TextInput accessibilityLabel={t('reqBudget')} value={budget} onChangeText={(v) => setBudget(priceTyping(v))} keyboardType="number-pad" placeholder="₹" placeholderTextColor="#8A938D" style={inputStyle as never} />
              </View>
            </View>
          </Block>

          <Block n="04" title={w('qWhere')}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="pin" size={16} color={W.green} />
              <Txt v="body">{pin ? w('nearPinArea', { area: areaName(pin, lang, pin) }) : me?.area || w('setPin')}</Txt>
            </View>
            <Note icon="shield" text={w('noFlatNumber')} />
          </Block>
        </View>

        {/* What makers will see, and how many */}
        <View style={{ width: 420, position: 'sticky', top: 24, gap: 12 } as object}>
          <Label color={W.muted}>{w('whatMakersSee')}</Label>
          <View style={{ borderWidth: 1, borderColor: W.line, borderRadius: 12, padding: 18, gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <Tag tone="gold" label={t(`cat_${cat}` as Key)} />
              <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{w('buyerIn', { area: pin ? areaName(pin, lang, pin) : me?.area || '—' })}</Txt>
            </View>
            <Serif size={19} lines={4}>{text.trim() || w('previewPh')}</Serif>
            <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>
              <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{`${t('reqBy')}: ${dateLabel(date)}`}</Txt>
              {!!qty && <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{`${t('reqQty')} ${qty}`}</Txt>}
              {b > 0 && <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{`${t('budgetLabel')} ${money(b)}`}</Txt>}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <Txt v="small" color={W.muted} style={{ flex: 1, fontSize: 13 }}>{w('noNameNoNumber')}</Txt>
              <View style={{ backgroundColor: W.green, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 }}><Txt v="smallBold" color="#FFFFFF" style={{ fontSize: 13 }}>{t('sendPrice')}</Txt></View>
            </View>
          </View>
          <View style={{ borderWidth: 1, borderColor: W.line, borderRadius: 12, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: W.soft }}>
            <View style={{ flex: 1 }}>
              <Txt v="bodyBold">{who.length ? w('nWillSee', { n: who.length }) : w('noneWillSeeYet')}</Txt>
              <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{who.length ? w('willSeeSub') : w('noneWillSeeSub')}</Txt>
            </View>
            <View style={{ flexDirection: 'row' }}>
              {who.slice(0, 4).map((s, i) => <View key={s.id} style={{ marginLeft: i ? -8 : 0, borderRadius: 18, borderWidth: 2, borderColor: W.soft }}><Avatar name={L(s.name)} photo={s.photo} tint={s.tint} size={32} /></View>)}
            </View>
          </View>
          <Btn full label={w('postFree')} icon="send" onPress={post} style={{ height: 52 }} />
          <Note icon="chat" text={w('afterPost')} />
        </View>
      </View>
    </ScrollView>
  );
}

function Block({ n, title, sub, children }: { n: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 24, borderTopWidth: 1, borderColor: W.line }}>
      <Txt v="h1" color={W.saffron} style={{ width: 60, fontFamily: 'Fraunces_400Regular_Italic', fontWeight: 'normal', fontSize: 28, lineHeight: 32 }}>{n}</Txt>
      <View style={{ flex: 1, gap: 10 }}>
        <View style={{ gap: 2 }}>
          <Serif size={20}>{title}</Serif>
          {sub && <Txt v="small" color={W.muted} style={{ fontSize: 13.5 }}>{sub}</Txt>}
        </View>
        {children}
      </View>
    </View>
  );
}
