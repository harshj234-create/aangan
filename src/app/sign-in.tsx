import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Button, Field, Notice, Screen, Txt } from '@/components/ui';
import { allowDemoAuth } from '@/config/launch';
import { CONSENT_VERSION, useStore } from '@/data/store';
import { sendOtp, verifyOtp } from '@/data/supabase';
import type { Mode } from '@/data/types';
import { useT } from '@/i18n';
import { colors, fonts } from '@/theme';

export default function SignIn() {
  const { mode } = useLocalSearchParams<{ mode: Mode }>();
  const { state, actions } = useStore();
  const { t } = useT();
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(!!state.session.consentVersion && state.session.consentVersion === CONSENT_VERSION);

  const digits = phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');

  const sendCode = async () => {
    if (!/^[6-9]\d{9}$/.test(digits)) return setErr(t('errPhone'));
    if (!consent) return setErr(t('errConsent'));
    setBusy(true);
    setErr('');
    const { error } = await sendOtp(digits);
    setBusy(false);
    if (error) return setErr(error.message || t('errCode'));
    actions.acceptConsent();
    setStep('code');
  };

  const verify = async () => {
    setBusy(true);
    setErr('');
    const { error } = await verifyOtp(digits, code.trim());
    if (error) {
      setBusy(false);
      return setErr(t('errCode'));
    }
    const ok = await actions.signInOnline(digits, mode === 'maker' ? 'maker' : 'buyer');
    setBusy(false);
    if (!ok) return setErr(t('errCode'));
    router.replace('/');
  };

  return (
    <Screen
      title=""
      footer={
        step === 'phone'
          ? <Button label={t('sendCode')} onPress={sendCode} busy={busy} />
          : <Button label={t('verify')} onPress={verify} busy={busy} />
      }
    >
      {step === 'phone' ? (
        <View style={{ gap: 16 }}>
          <Txt v="h1">{t('signInTitle')}</Txt>
          <Txt v="body" color={colors.inkMuted}>{t('signInSub')}</Txt>
          <Field label={t('mobile')} value={phone} onChangeText={(v) => { setPhone(v); setErr(''); }} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" placeholder="98765 43210" maxLength={14} error={err} autoFocus />
          <View style={{ gap: 8 }}>
            <Txt v="smallBold" color={colors.inkMuted}>{t('chooseLanguage')}</Txt>
            <LanguagePicker />
          </View>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: consent }}
            onPress={() => { setConsent((c) => !c); setErr(''); }}
            style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}
          >
            <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: consent ? colors.emerald : colors.line, backgroundColor: consent ? colors.emerald : colors.ivory, marginTop: 2 }} />
            <Text allowFontScaling style={{ flex: 1, fontSize: 14, lineHeight: 20, fontFamily: fonts.body, color: colors.inkMuted }}>
              {t('consentPrefix')}{' '}
              <Text allowFontScaling style={{ fontFamily: fonts.bodyBold, color: colors.emerald }} onPress={() => router.push('/legal/privacy')}>{t('privacyPolicy')}</Text>
              {' '}{t('consentAnd')}{' '}
              <Text allowFontScaling style={{ fontFamily: fonts.bodyBold, color: colors.emerald }} onPress={() => router.push('/legal/terms')}>{t('termsOfUse')}</Text>
              .
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ gap: 16 }}>
          <Txt v="h1">{t('codeTitle')}</Txt>
          <Txt v="body" color={colors.inkMuted}>{t('codeSub', { phone: digits })}</Txt>
          <Field label={t('code')} value={code} onChangeText={(v) => { setCode(v); setErr(''); }} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} error={err} autoFocus />
          {allowDemoAuth && <Notice text={t('demoCode')} tone="amber" />}
          {!allowDemoAuth && <Notice text={t('otpSentOnline')} />}
          <Button label={t('changeNumber')} kind="ghost" small onPress={() => { setStep('phone'); setCode(''); setErr(''); }} />
        </View>
      )}
    </Screen>
  );
}
