import { Country, parsePhone, phoneText, uaeTesting } from '@/lib/phone';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Button, Field, Notice, Screen, Shake, Txt } from '@/components/ui';
import { buzz } from '@/lib/haptics';
import { allowDemoAuth } from '@/config/launch';
import { CONSENT_VERSION, useStore } from '@/data/store';
import { sendOtp, verifyOtp } from '@/data/supabase';
import { useT } from '@/i18n';
import { safeNext } from '@/lib/nav';
import { useWide } from '@/lib/wide';
import { AuthShell } from '@/components/web/WebAuth';
import { Btn, W } from '@/components/web/look';
import { colors, fonts } from '@/theme';

const RESEND_SECONDS = 30;

export default function SignIn() {
  const { mode, next } = useLocalSearchParams<{ mode?: string; next?: string }>();
  const { state, actions } = useStore();
  const { t } = useT();
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [misses, setMisses] = useState(0);
  const [wait, setWait] = useState(0);
  const [consent, setConsent] = useState(state.session.consentVersion === CONSENT_VERSION);

  const [country, setCountry] = useState<Country>('in');
  const digits = parsePhone(phone, country);
  // Laptops get a website sign-in page; phones keep this screen as it is.
  const wide = useWide();
  const box = wide ? { backgroundColor: W.bg, borderColor: W.field, borderRadius: 8 } : null;

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const sendCode = async (resend = false) => {
    if (!digits) return setErr(t(country === 'ae' ? 'errPhoneUae' : 'errPhone'));
    if (!consent) return setErr(t('errConsent'));
    setBusy(true);
    setErr('');
    const { error } = await sendOtp(digits);
    setBusy(false);
    if (error) {
      // Provider errors can carry account details; show people a plain line only.
      if (__DEV__) console.warn('sendOtp', error.message);
      const m = error.message || '';
      return setErr(t(/rate|too many|seconds/i.test(m) ? 'errSendWait' : 'errSend'));
    }
    actions.acceptConsent();
    setStep('code');
    setWait(RESEND_SECONDS);
    setInfo(resend ? t('codeResent') : '');
  };

  const verify = async (value = code) => {
    if (busy || value.length !== 6) return;
    setBusy(true);
    setErr('');
    const { error } = await verifyOtp(digits, value);
    const ok = !error && (await actions.signInOnline(digits, mode === 'maker' ? 'maker' : 'buyer'));
    setBusy(false);
    if (!ok) {
      setCode('');
      setMisses((m) => m + 1);
      buzz('error');
      return setErr(t('errCode'));
    }
    router.replace(safeNext(next) as never);
  };

  const onCode = (v: string) => {
    const d = v.replace(/\D/g, '').slice(0, 6);
    setCode(d);
    setErr('');
    if (d.length === 6) verify(d);
  };

  if (step === 'code') {
    const left = 6 - code.length;
    const codeFields = (
      <>
        <Shake on={misses}>
          <Field label={t('code')} value={code} onChangeText={onCode} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} error={err} hint={left > 0 && code.length > 0 ? (left === 1 ? t('codeLeftOne') : t('codeLeft', { n: left })) : undefined} autoFocus style={[{ fontSize: 24, letterSpacing: 8 }, box]} />
        </Shake>
        {!!info && <Notice text={info} />}
        {allowDemoAuth && <Notice text={t('demoCode')} tone="amber" />}
        <Notice tone="amber" icon="shield" text={t('otpNeverShare')} />
      </>
    );
    const codeLinks = (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button label={wait > 0 ? t('resendIn', { s: wait }) : t('resend')} kind="ghost" small disabled={wait > 0 || busy} onPress={() => sendCode(true)} />
        <Button label={t('changeNumber')} kind="ghost" small onPress={() => { setStep('phone'); setCode(''); setErr(''); setInfo(''); }} />
      </View>
    );
    if (wide) {
      return (
        <AuthShell step={2} title={t('codeTitle')} sub={t('codeSub', { phone: phoneText(digits) })} action={<Btn label={t('verify')} full onPress={() => verify()} disabled={busy || code.length !== 6} />} below={codeLinks}>
          {codeFields}
        </AuthShell>
      );
    }
    return (
      <Screen title="" footer={<Button label={t('verify')} onPress={() => verify()} busy={busy} disabled={code.length !== 6} />}>
        <View style={{ gap: 16 }}>
          <Txt v="h1">{t('codeTitle')}</Txt>
          <Txt v="body" color={colors.inkMuted}>{t('codeSub', { phone: phoneText(digits) })}</Txt>
          {codeFields}
          {codeLinks}
        </View>
      </Screen>
    );
  }

  const phoneFields = (
    <>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
        <Pressable
          disabled={!uaeTesting}
          accessibilityRole={uaeTesting ? 'button' : undefined}
          accessibilityLabel={uaeTesting ? t('switchCountry') : undefined}
          onPress={() => { setCountry((c) => (c === 'in' ? 'ae' : 'in')); setErr(''); }}
          style={{ height: 52, paddingHorizontal: 14, borderRadius: wide ? 8 : 4, backgroundColor: wide ? W.soft : colors.ivory2, borderWidth: 1, borderColor: wide ? W.field : colors.fieldLine, justifyContent: 'center', flexDirection: 'row', alignItems: 'center', gap: 4 }}
        >
          <Txt v="bodyBold">{country === 'ae' ? '+971' : '+91'}</Txt>
          {uaeTesting && <Icon name="chevronDown" size={14} color={colors.inkMuted} />}
        </Pressable>
        <View style={{ flex: 1 }}>
          <Field label={t('mobile')} value={phone} onChangeText={(v) => { setPhone(v); setErr(''); }} keyboardType="phone-pad" autoComplete="tel-national" textContentType="telephoneNumber" placeholder={country === 'ae' ? '50 123 4567' : '98765 43210'} maxLength={14} autoFocus onSubmitEditing={() => sendCode()} style={box} />
        </View>
      </View>
      {!!err && <Txt v="small" color={colors.danger}>{err}</Txt>}
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: consent }}
        aria-checked={consent}
        onPress={() => { setConsent((c) => !c); setErr(''); }}
        hitSlop={8}
        style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', minHeight: 44 }}
      >
        <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: consent ? colors.emerald : colors.fieldLine, backgroundColor: consent ? colors.emerald : colors.ivory, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
          {consent && <Icon name="check" size={16} color={colors.ivory} strokeWidth={2.5} />}
        </View>
        <Text allowFontScaling style={{ flex: 1, fontSize: 14, lineHeight: 20, fontFamily: fonts.body, color: colors.inkMuted }}>
          {t('consentPrefix')}{' '}
          <Text style={{ fontFamily: fonts.bodyBold, color: colors.emerald }} onPress={() => router.push('/legal/privacy')}>{t('privacyPolicy')}</Text>
          {' '}{t('consentAnd')}{' '}
          <Text style={{ fontFamily: fonts.bodyBold, color: colors.emerald }} onPress={() => router.push('/legal/terms')}>{t('termsOfUse')}</Text>
          .
        </Text>
      </Pressable>
      <Notice tone="amber" icon="shield" text={t('otpNeverShare')} />
    </>
  );

  if (wide) {
    return (
      <AuthShell step={1} title={t('signInTitle')} sub={t('signInSub')} action={<Btn label={busy ? '…' : t('sendCode')} full onPress={() => sendCode()} disabled={busy} />}>
        {phoneFields}
      </AuthShell>
    );
  }

  return (
    <Screen title="" footer={<Button label={t('sendCode')} onPress={() => sendCode()} busy={busy} />}>
      <View style={{ gap: 16 }}>
        <Txt v="h1">{t('signInTitle')}</Txt>
        <Txt v="body" color={colors.inkMuted}>{t('signInSub')}</Txt>
        {phoneFields}
      </View>
    </Screen>
  );
}
