import { goBack } from '@/lib/nav';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { pickPhoto } from '@/components/photo';
import { Avatar, Button, Card, Chip, Divider, Field, Grid, Row, Screen, Stepper, Toggle, Txt } from '@/components/ui';
import { sellsFood, tx, useMe, useStore } from '@/data/store';
import type { Shop } from '@/data/types';
import { useT } from '@/i18n';
import { colors } from '@/theme';
import { isPincode } from '@/lib/pincode';

export default function ShopSettings() {
  const { myShop } = useMe();
  if (!myShop) return <Redirect href="/maker/setup" />;
  return <ShopSettingsForm shop={myShop} />;
}

function ShopSettingsForm({ shop: s }: { shop: Shop }) {
  const { actions } = useStore();
  const { t, lang } = useT();
  // "Add pickup address" on an order opens this page with ?focus=pickup: bring that field into view and focus it.
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const wantPickup = focus === 'pickup';
  const pickupRef = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!wantPickup || Platform.OS !== 'web') return;
    const id = setTimeout(() => (pickupRef.current as unknown as HTMLElement | null)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }), 300);
    return () => clearTimeout(id);
  }, [wantPickup]);
  const [name, setName] = useState(tx(s.name, lang));
  const [story, setStory] = useState(tx(s.story, lang));
  const [photo, setPhoto] = useState(s.photo);
  const [days, setDays] = useState(s.days);
  const [from, setFrom] = useState(s.fromHour);
  const [to, setTo] = useState(s.toHour);
  const [cap, setCap] = useState(s.capacity);
  const [holiday, setHoliday] = useState(s.holiday);
  const [pickup, setPickup] = useState(s.pickup);
  const [pickupAddress, setPickupAddress] = useState(s.pickupAddress ?? '');
  const [deliver, setDeliver] = useState(s.deliver);
  const [radiusKm, setRadius] = useState(s.radiusKm);
  const [charge, setCharge] = useState(String(s.deliveryCharge));
  const [fssai, setFssai] = useState(s.fssai ?? '');
  const [upiVpa, setUpiVpa] = useState(s.upiVpa ?? '');
  const [pin, setPin] = useState(s.pincode ?? '');
  const dayNames = t('dayNames').split(',');

  const save = () => {
    actions.updateShop({
      name: name.trim() || s.name, story: story.trim(), photo, days: days.length ? days : s.days, fromHour: from, toHour: Math.max(to, from + 1), capacity: cap,
      holiday, pickup: pickup || !deliver, pickupAddress: pickupAddress.trim() || undefined, deliver, radiusKm, deliveryCharge: parseInt(charge, 10) || 0, fssai: fssai.trim() || undefined, upiVpa: upiVpa.trim() || undefined,
      ...(isPincode(pin) ? { pincode: pin } : {}),
    });
    goBack();
  };

  return (
    // Laptops: the four groups of settings in two columns, Save where they end.
    <Screen title={t('shopSettings')} footer={<Button label={t('save')} onPress={save} />} layout="full">
      <Grid cols={2} gap={24}>
      <Card>
        <Row gap={14}>
          <Avatar name={name} photo={photo} tint={s.tint} size={64} />
          <Button label={photo ? t('changePhoto') : t('productPhoto')} kind="secondary" small icon="camera" onPress={async () => { const u = await pickPhoto(false); if (u) setPhoto(u); }} />
        </Row>
        <Field label={t('shopName')} value={name} onChangeText={setName} />
        <Field label={t('story')} value={story} onChangeText={setStory} placeholder={t('storyPh')} />
        <Field label={t('shopPin')} value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, '').slice(0, 6))} placeholder={t('pinPh')} keyboardType="number-pad" inputMode="numeric" maxLength={6} autoComplete="postal-code" hint={t('shopPinHint')} error={pin && !isPincode(pin) ? t('pinBad') : undefined} />
      </Card>

      <Card>
        <Toggle label={t('holiday')} sub={t('holidayNote')} value={holiday} onChange={setHoliday} />
        <Divider />
        <Txt v="bodyBold">{t('daysOpen')}</Txt>
        <Row gap={8} wrap>
          {dayNames.map((d, i) => <Chip key={i} label={d} selected={days.includes(i)} onPress={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i].sort())} />)}
        </Row>
        <Txt v="bodyBold">{t('hours')}</Txt>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt v="body">{t('opensAt')} · {from}:00</Txt>
          <Stepper label={t('opensAt')} value={from} min={5} max={22} onChange={setFrom} />
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt v="body">{t('closesAt')} · {to}:00</Txt>
          <Stepper label={t('closesAt')} value={to} min={6} max={23} onChange={setTo} />
        </Row>
        <Divider />
        <Txt v="bodyBold">{t('capacity')}</Txt>
        <Stepper label={t('capacity')} value={cap} min={1} max={50} onChange={setCap} />
        <Txt v="small" color={colors.inkMuted}>{t('capacityNote')}</Txt>
      </Card>

      <Card>
        <Toggle label={t('offerPickup')} value={pickup} onChange={setPickup} />
        {pickup && <View ref={pickupRef}><Field label={t('pickupAddress')} value={pickupAddress} onChangeText={setPickupAddress} hint={t('pickupAddressNote')} multiline autoFocus={wantPickup} /></View>}
        <Divider />
        <Toggle label={t('offerDelivery')} value={deliver} onChange={setDeliver} />
        {deliver && (
          <View style={{ gap: 12 }}>
            <Txt v="smallBold">{t('radius')}</Txt>
            <Stepper label={t('radius')} value={radiusKm} min={1} max={15} onChange={setRadius} />
            <Field label={t('deliveryCharge')} value={charge} onChangeText={setCharge} keyboardType="number-pad" />
          </View>
        )}
      </Card>

      <Card>
        <Field label={`${t('fssaiNumber')}${sellsFood(s) ? '' : ` (${t('optional')})`}`} value={fssai} onChangeText={setFssai} keyboardType="number-pad" maxLength={14} hint={sellsFood(s) ? t('fssaiNote') : undefined} />
        <Field label={t('upiVpa')} value={upiVpa} onChangeText={setUpiVpa} placeholder={t('upiVpaPh')} autoCapitalize="none" />
      </Card>
      </Grid>
    </Screen>
  );
}
