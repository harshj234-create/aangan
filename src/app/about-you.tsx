import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Button, Chip, Field, Row, Screen, Txt } from '@/components/ui';
import { LAUNCH_AREAS } from '@/config/launch';
import { isEmail, useMe, useStore } from '@/data/store';
import { useT } from '@/i18n';
import { safeNext } from '@/lib/nav';
import { colors } from '@/theme';

const KNOWN: string[] = LAUNCH_AREAS.map((a) => a.en);
const phoneText = (p?: string) => (p && p.length === 10 ? `+91 ${p.slice(0, 5)} ${p.slice(5)}` : p ? `+91 ${p}` : '');

/** Account setup after the sign-in code (new users), and profile editing later. */
export default function AboutYou() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { actions } = useStore();
  const { me } = useMe();
  const { t, lang } = useT();
  const [isNew] = useState(!me?.name);
  const [name, setName] = useState(me?.name ?? '');
  const [email, setEmail] = useState(me?.email ?? '');
  const [area, setArea] = useState(me?.area ?? '');
  const [address, setAddress] = useState(me?.address ?? '');
  const [other, setOther] = useState(!!me?.area && !KNOWN.includes(me.area));
  const [err, setErr] = useState<{ name?: string; email?: string; area?: string }>({});

  const save = () => {
    const n = name.trim().replace(/\s+/g, ' ');
    const e = {
      name: (n.match(/\p{L}/gu) || []).length >= 2 ? undefined : t('errFullName'),
      email: !email.trim() || isEmail(email) ? undefined : t('errEmail'),
      area: area.trim() ? undefined : t('errArea'),
    };
    setErr(e);
    if (e.name || e.email || e.area) return;
    actions.updateUser({ name: n, email: email.trim(), area: area.trim(), address: address.trim() });
    if (isNew) router.replace(safeNext(next) as never);
    else router.back();
  };

  return (
    <Screen title="" back={!isNew} footer={<Button label={isNew ? t('createAccount') : t('save')} onPress={save} />}>
      <View style={{ gap: 6 }}>
        <Txt v="h1">{isNew ? t('createAccount') : t('yourProfile')}</Txt>
        {isNew && <Txt v="body" color={colors.inkMuted}>{t('createAccountSub')}</Txt>}
      </View>

      <Field label={t('fullName')} value={name} onChangeText={(v) => { setName(v); setErr({ ...err, name: undefined }); }} autoComplete="name" textContentType="name" autoCapitalize="words" maxLength={60} hint={t('fullNameHint')} error={err.name} autoFocus={isNew} />

      <View style={{ gap: 8 }}>
        <Txt v="smallBold" color={colors.inkMuted}>{t('mobile')}</Txt>
        <Row gap={10} style={{ minHeight: 52, paddingHorizontal: 14, borderRadius: 4, backgroundColor: colors.ivory2, borderWidth: 1, borderColor: colors.fieldLine }}>
          <Txt v="bodyBold" style={{ flex: 1 }}>{phoneText(me?.phone)}</Txt>
          <Icon name="check" size={16} color={colors.emerald} strokeWidth={2.5} />
          <Txt v="smallBold" color={colors.emerald}>{t('verified')}</Txt>
        </Row>
        <Txt v="small" color={colors.inkMuted}>{t('mobileHint')}</Txt>
      </View>

      <Field label={t('emailOptional')} value={email} onChangeText={(v) => { setEmail(v); setErr({ ...err, email: undefined }); }} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" autoCapitalize="none" autoCorrect={false} maxLength={120} placeholder="name@example.com" hint={t('emailHint')} error={err.email} />

      <View style={{ gap: 8 }}>
        <Txt v="smallBold" color={colors.inkMuted}>{t('yourArea')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {LAUNCH_AREAS.map((a) => (
            <Chip key={a.en} label={lang === 'hi' ? a.hi : a.en} selected={!other && area === a.en} onPress={() => { setOther(false); setArea(a.en); setErr({ ...err, area: undefined }); }} />
          ))}
          <Chip label={t('areaOther')} selected={other} onPress={() => { setOther(true); setArea(''); }} />
        </View>
        {other && <Field value={area} onChangeText={(v) => { setArea(v); setErr({ ...err, area: undefined }); }} placeholder={t('areaPh')} accessibilityLabel={t('yourArea')} maxLength={60} />}
        {!!err.area && <Txt v="small" color={colors.danger}>{err.area}</Txt>}
      </View>

      <Field label={t('homeAddressOptional')} value={address} onChangeText={setAddress} multiline maxLength={300} autoComplete="street-address" textContentType="fullStreetAddress" placeholder={t('homeAddressPh')} hint={t('homeAddressHint')} />
    </Screen>
  );
}
