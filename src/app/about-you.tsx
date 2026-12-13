import { phoneText } from '@/lib/phone';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Button, Chip, Field, Row, Screen, Txt } from '@/components/ui';
import { isEmail, useMe, useStore } from '@/data/store';
import { useT } from '@/i18n';
import { safeNext, goBack } from '@/lib/nav';
import { isPincode, lookupPincode, type PinInfo } from '@/lib/pincode';
import { colors } from '@/theme';
import { useWide } from '@/lib/wide';
import { AuthShell } from '@/components/web/WebAuth';
import { Btn, W } from '@/components/web/look';

type Errs = Partial<Record<'name' | 'email' | 'pincode' | 'house' | 'building' | 'area' | 'city', string>>;

/** Account setup after the sign-in code (new users), and profile editing later. */
export default function AboutYou() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { actions } = useStore();
  const { me } = useMe();
  const { t } = useT();
  const a = me?.addressParts;
  const [isNew] = useState(!me?.name);
  const [name, setName] = useState(me?.name ?? '');
  const [email, setEmail] = useState(me?.email ?? '');
  const [pincode, setPincode] = useState(a?.pincode ?? '');
  const [house, setHouse] = useState(a?.house ?? '');
  const [building, setBuilding] = useState(a?.building ?? '');
  const [street, setStreet] = useState(a?.street ?? '');
  const [area, setArea] = useState(a?.area ?? '');
  const [city, setCity] = useState(a?.city ?? '');
  const [state, setStateName] = useState(a?.state ?? '');
  const [pin, setPin] = useState<PinInfo | null>(null);
  const [looking, setLooking] = useState(false);
  const [err, setErr] = useState<Errs>({});
  // Laptops get a website page; phones keep this screen as it is.
  const wide = useWide();
  const box = wide ? { backgroundColor: W.bg, borderColor: W.field, borderRadius: 8 } : null;
  const clear = (k: keyof Errs) => setErr((e) => ({ ...e, [k]: undefined }));

  const latest = useRef('');
  // Fill area, city and state from the pincode as soon as it has 6 digits.
  const onPincode = (v: string) => {
    const p = v.replace(/\D/g, '').slice(0, 6);
    setPincode(p);
    clear('pincode');
    latest.current = p;
    setPin(null);
    setLooking(false);
    if (!isPincode(p)) return;
    setLooking(true);
    lookupPincode(p).then((info) => {
      if (latest.current !== p) return;
      setLooking(false);
      setPin(info);
      if (!info || (!info.city && !info.state && !info.places.length)) return setErr((e) => ({ ...e, pincode: t('errPincodeUnknown') }));
      if (info.area) setArea((cur) => cur || info.area!);
      if (info.city) setCity(info.city);
      if (info.state) setStateName(info.state);
    });
  };

  const save = () => {
    const n = name.trim().replace(/\s+/g, ' ');
    const e: Errs = {
      name: (n.match(/\p{L}/gu) || []).length >= 2 ? undefined : t('errFullName'),
      email: !email.trim() || isEmail(email) ? undefined : t('errEmail'),
      pincode: isPincode(pincode) ? err.pincode : t('errPincode'),
      house: house.trim() ? undefined : t('errHouse'),
      building: building.trim() ? undefined : t('errBuilding'),
      area: area.trim() ? undefined : t('errArea'),
      city: city.trim() ? undefined : t('errCity'),
    };
    setErr(e);
    if (Object.values(e).some(Boolean)) return;
    actions.updateUser({
      name: n,
      email: email.trim(),
      addressParts: { house, building, street, area, city: city.trim(), state: state.trim(), pincode },
    });
    if (isNew) router.replace(safeNext(next) as never);
    else goBack();
  };

  const form = (
    <>
      <Field label={t('fullName')} value={name} onChangeText={(v) => { setName(v); clear('name'); }} autoComplete="name" textContentType="name" autoCapitalize="words" maxLength={60} hint={t('fullNameHint')} error={err.name} autoFocus={isNew} style={box} />

      <View style={{ gap: 8 }}>
        <Txt v="smallBold" color={colors.inkMuted}>{t('mobile')}</Txt>
        <Row gap={10} style={{ minHeight: 52, paddingHorizontal: 14, borderRadius: wide ? 8 : 4, backgroundColor: wide ? W.soft : colors.ivory2, borderWidth: 1, borderColor: wide ? W.field : colors.fieldLine }}>
          <Txt v="bodyBold" style={{ flex: 1 }}>{phoneText(me?.phone)}</Txt>
          <Icon name="check" size={16} color={colors.emerald} strokeWidth={2.5} />
          <Txt v="smallBold" color={colors.emerald}>{t('verified')}</Txt>
        </Row>
        <Txt v="small" color={colors.inkMuted}>{t('mobileHint')}</Txt>
      </View>

      <Field label={t('emailOptional')} value={email} onChangeText={(v) => { setEmail(v); clear('email'); }} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" autoCapitalize="none" autoCorrect={false} maxLength={120} placeholder="name@example.com" hint={t('emailHint')} error={err.email} style={box} />

      <View style={{ gap: 4, marginTop: 8 }}>
        <Txt v="h2">{t('yourAddress')}</Txt>
        <Txt v="small" color={colors.inkMuted}>{t('yourAddressSub')}</Txt>
      </View>

      <View style={{ gap: 8 }}>
        <Field label={t('pincode')} value={pincode} onChangeText={onPincode} keyboardType="number-pad" autoComplete="postal-code" textContentType="postalCode" maxLength={6} placeholder="201014" error={err.pincode} style={box} />
        {looking && <Row gap={8}><ActivityIndicator color={colors.emerald} /><Txt v="small" color={colors.inkMuted}>{t('pincodeLooking')}</Txt></Row>}
        {!looking && pin && !err.pincode && (
          <Row gap={8}>
            <Icon name={pin.served ? 'check' : 'info'} size={16} color={pin.served ? colors.emerald : colors.saffronInk} strokeWidth={2.5} />
            <Txt v="small" color={pin.served ? colors.emerald : colors.saffronInk} style={{ flex: 1 }}>{pin.served ? t('pincodeServed') : t('pincodeNotServed')}</Txt>
          </Row>
        )}
      </View>

      <Field label={t('house')} value={house} onChangeText={(v) => { setHouse(v); clear('house'); }} maxLength={80} placeholder={t('housePh')} autoComplete="address-line1" error={err.house} style={box} />
      <Field label={t('building')} value={building} onChangeText={(v) => { setBuilding(v); clear('building'); }} maxLength={120} placeholder={t('buildingPh')} autoComplete="address-line2" error={err.building} style={box} />
      <Field label={t('streetOptional')} value={street} onChangeText={setStreet} maxLength={120} placeholder={t('streetPh')} style={box} />

      <View style={{ gap: 8 }}>
        <Field label={t('areaLocality')} value={area} onChangeText={(v) => { setArea(v); clear('area'); }} maxLength={60} placeholder={t('areaPh')} error={err.area} style={box} />
        {!!pin?.places.length && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[...new Set([pin.area, ...pin.places].filter(Boolean) as string[])].slice(0, 6).map((p) => (
              <Chip key={p} label={p} selected={area === p} onPress={() => { setArea(p); clear('area'); }} />
            ))}
          </View>
        )}
      </View>

      <Row gap={12} style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}><Field label={t('city')} value={city} onChangeText={(v) => { setCity(v); clear('city'); }} maxLength={60} error={err.city} /></View>
        <View style={{ flex: 1 }}><Field label={t('stateName')} value={state} onChangeText={setStateName} maxLength={60} /></View>
      </Row>
      <Txt v="small" color={colors.inkMuted}>{t('homeAddressHint')}</Txt>
    </>
  );

  if (wide) {
    return (
      <AuthShell step={isNew ? 3 : undefined} title={isNew ? t('createAccount') : t('yourProfile')} sub={isNew ? t('createAccountSub') : undefined} action={<Btn label={isNew ? t('createAccount') : t('save')} full onPress={save} />}>
        {form}
      </AuthShell>
    );
  }

  return (
    <Screen title="" back={!isNew} footer={<Button label={isNew ? t('createAccount') : t('save')} onPress={save} />}>
      <View style={{ gap: 6 }}>
        <Txt v="h1">{isNew ? t('createAccount') : t('yourProfile')}</Txt>
        {isNew && <Txt v="body" color={colors.inkMuted}>{t('createAccountSub')}</Txt>}
      </View>
      {form}
    </Screen>
  );
}
