import { goBack } from '@/lib/nav';
import { priceTyping, rupeesInput } from '@/lib/money';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { pickPhoto } from '@/components/photo';
import { Button, Chip, Field, FieldRow, Row, Screen, SidePanel, Txt } from '@/components/ui';
import { tx, useStore } from '@/data/store';
import { useT } from '@/i18n';
import { useWide } from '@/lib/wide';
import { colors, radius } from '@/theme';

// Add a product in three taps: photo, name, price. Everything else is optional.

export default function ProductForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, actions } = useStore();
  const { t, lang } = useT();
  const existing = id ? state.products[id] : undefined;
  const [photo, setPhoto] = useState(existing?.photo);
  const [titleEn, setTitleEn] = useState(existing?.titleEn || (existing ? tx(existing.name, 'en') : ''));
  const [titleHi, setTitleHi] = useState(existing?.titleHi || (existing ? tx(existing.name, 'hi') : ''));
  const [price, setPrice] = useState(existing ? String(existing.price) : '');
  const [unit, setUnit] = useState(existing?.unit ? tx(existing.unit, lang) : '');
  const [descEn, setDescEn] = useState(existing?.descriptionEn || (existing?.description ? tx(existing.description, 'en') : ''));
  const [descHi, setDescHi] = useState(existing?.descriptionHi || (existing?.description ? tx(existing.description, 'hi') : ''));
  const [notice, setNotice] = useState(existing?.noticeDays ?? 1);
  const [hours, setHours] = useState(String(existing?.leadTimeHours ?? (existing?.noticeDays ?? 1) * 24));
  const [eggless, setEggless] = useState(!!existing?.isEggless);
  const [err, setErr] = useState('');
  const wide = useWide();

  const save = () => {
    const p = parseInt(rupeesInput(price), 10);
    if (!titleEn.trim() || !p || p > 100000) return setErr(t('errProduct'));
    const lead = parseInt(hours.replace(/\D/g, ''), 10);
    actions.saveProduct({
      id, name: titleEn.trim(), price: p, unit: unit.trim() || undefined, description: descEn.trim() || undefined, noticeDays: notice, photo,
      titleEn: titleEn.trim(), titleHi: titleHi.trim() || undefined, descriptionEn: descEn.trim() || undefined, descriptionHi: descHi.trim() || undefined,
      isEggless: eggless, leadTimeHours: Number.isFinite(lead) ? lead : notice * 24,
    });
    goBack();
  };

  const photoBox = (
      <Pressable accessibilityRole="button" accessibilityLabel={photo ? t('changePhoto') : t('productPhoto')} onPress={async () => { const u = await pickPhoto(false); if (u) setPhoto(u); }} style={{ alignItems: 'center', gap: 8 }}>
        {photo ? <Image source={{ uri: photo }} style={{ width: 180, height: 180, borderRadius: radius.lg }} /> : (
          <View style={{ width: 180, height: 180, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.inkMuted, backgroundColor: colors.ivory2, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Icon name="camera" size={36} color={colors.emerald} />
            <Txt v="smallBold" color={colors.emerald}>{t('productPhoto')}</Txt>
          </View>
        )}
        {!!photo && <Txt v="smallBold" color={colors.emerald}>{t('changePhoto')}</Txt>}
        <Txt v="small" color={colors.inkMuted}>{t('photoOwnWork')}</Txt>
      </Pressable>
  );

  return (
    <Screen
      title={existing ? t('edit') : t('addProduct')}
      footer={<>{!!err && <Txt v="small" color={colors.danger}>{err}</Txt>}<Button label={t('save')} onPress={save} /></>}
      // Laptops: the photo and Save on the right; English and Hindi fields side by side.
      aside={wide ? <SidePanel>{photoBox}</SidePanel> : undefined}
    >
      {!wide && photoBox}
      <FieldRow>
        <Field label={t('titleEn')} value={titleEn} onChangeText={(v) => { setTitleEn(v); setErr(''); }} placeholder={t('productNamePh')} hint={t('voiceTip')} />
        <Field label={`${t('titleHi')} (${t('optional')})`} value={titleHi} onChangeText={setTitleHi} />
      </FieldRow>
      <FieldRow>
        <Field label={t('price')} value={price} onChangeText={(v) => { setPrice(priceTyping(v)); setErr(''); }} keyboardType="number-pad" placeholder="650" />
        <Field label={`${t('unit')} (${t('optional')})`} value={unit} onChangeText={setUnit} placeholder={t('unitPh')} />
      </FieldRow>
      <FieldRow>
        <Field label={`${t('descEn')} (${t('optional')})`} value={descEn} onChangeText={setDescEn} multiline />
        <Field label={`${t('descHi')} (${t('optional')})`} value={descHi} onChangeText={setDescHi} multiline />
      </FieldRow>
      <View style={wide ? { alignSelf: 'flex-start' } : undefined}><Chip label={t('eggless')} selected={eggless} onPress={() => setEggless(!eggless)} /></View>
      <View style={{ gap: 10 }}>
        <Txt v="smallBold">{t('notice')}</Txt>
        <Row gap={8} wrap>
          {[0, 1, 2, 3, 5, 7].map((n) => <Chip key={n} label={n === 0 ? t('noticeNone') : t(n === 1 ? 'noticeDays' : 'noticeDaysMany', { n })} selected={notice === n} onPress={() => { setNotice(n); setHours(String(n * 24)); }} />)}
        </Row>
      </View>
      <Field label={t('leadHours')} value={hours} onChangeText={setHours} keyboardType="number-pad" />
      {existing && <Button label={t('deleteProduct')} kind="danger" small onPress={() => { actions.deleteProduct(existing.id); goBack(); }} />}
    </Screen>
  );
}
