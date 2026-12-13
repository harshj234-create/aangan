import { useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, Field, Row, Sheet, Txt } from '@/components/ui';
import { useLang, useStore } from '@/data/store';
import { useT } from '@/i18n';
import { inLaunchRegion, isPincode, placeOf } from '@/lib/pincode';
import { colors } from '@/theme';

/** Quick picks for places we start in. Any PIN code works; these just save typing. */
const QUICK: { pin: string; en: string; hi: string }[] = [
  { pin: '201014', en: 'Indirapuram', hi: 'इंदिरापुरम' },
  { pin: '201301', en: 'Noida', hi: 'नोएडा' },
  { pin: '201306', en: 'Greater Noida West', hi: 'ग्रेटर नोएडा वेस्ट' },
  { pin: '110092', en: 'East Delhi', hi: 'पूर्वी दिल्ली' },
  { pin: '226010', en: 'Lucknow', hi: 'लखनऊ' },
  { pin: '250001', en: 'Meerut', hi: 'मेरठ' },
];

/** Label for the header: the quick-pick name, else the city, else the PIN code itself. */
export function pinLabel(pin: string | undefined, lang: 'en' | 'hi', fallback: string) {
  if (!pin) return fallback;
  const q = QUICK.find((x) => x.pin === pin);
  if (q) return lang === 'hi' ? q.hi : q.en;
  const place = placeOf(pin);
  return place ? `${place} · ${pin}` : pin;
}

/** Just the place name for a PIN code (quick-pick name, else district or city), so pages say "Makers near Indirapuram", not a number. */
export function areaName(pin: string | undefined, lang: 'en' | 'hi', fallback: string) {
  if (!pin) return fallback;
  const q = QUICK.find((x) => x.pin === pin);
  if (q) return lang === 'hi' ? q.hi : q.en;
  return placeOf(pin) || pin;
}

/** Buyer types a PIN code; makers near it (same state, closest first) load. Replaces the four fixed areas. */
export function PinSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} title={useT().t('pinTitle')}>
      {visible ? <PinForm onClose={onClose} /> : null}
    </Sheet>
  );
}

/** Mounted fresh each time the sheet opens, so it starts from the saved PIN code. */
function PinForm({ onClose }: { onClose: () => void }) {
  const { state, actions } = useStore();
  const { lang } = useLang();
  const { t } = useT();
  const [pin, setPin] = useState(state.session.pincode || '');
  const [err, setErr] = useState('');

  const ready = isPincode(pin);
  const place = ready ? placeOf(pin) : undefined;
  const live = ready && inLaunchRegion(pin);
  const choose = (p: string) => {
    if (!isPincode(p)) { setErr(t('pinBad')); return; }
    actions.setPincode(p);
    onClose();
  };

  return (
      <View style={{ gap: 14 }}>
        <Txt v="body" color={colors.inkMuted}>{t('pinSub')}</Txt>
        <Field
          value={pin}
          onChangeText={(v) => { setPin(v.replace(/\D/g, '').slice(0, 6)); setErr(''); }}
          placeholder={t('pinPh')}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={6}
          autoComplete="postal-code"
          textContentType="postalCode"
          returnKeyType="search"
          onSubmitEditing={() => choose(pin)}
          error={err}
          accessibilityLabel={t('pinPh')}
        />
        {ready ? (
          <Txt v="small" color={live ? colors.emerald : colors.inkMuted}>
            {live ? t('pinLive', { place: place || pin }) : t('pinSoon')}
          </Txt>
        ) : null}
        <Button label={t('pinShow')} icon="pin" onPress={() => choose(pin)} disabled={!ready} />
        <Txt v="smallBold" color={colors.inkMuted}>{t('pinQuick')}</Txt>
        <Row gap={8} wrap>
          {QUICK.map((q) => (
            <Chip key={q.pin} label={lang === 'hi' ? q.hi : q.en} selected={state.session.pincode === q.pin} onPress={() => choose(q.pin)} />
          ))}
        </Row>
      </View>
  );
}
