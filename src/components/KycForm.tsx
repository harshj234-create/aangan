import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Badge, Button, Field, FieldRow, Notice, Row, TextLink, Txt } from '@/components/ui';
import { EMPTY_KYC, ifscLookup, loadKyc, maskAccount, maskPan, RX, saveKyc, type Kyc, type KycFields, type KycStatus } from '@/data/kyc';
import { testSite } from '@/config/launch';
import { useStore } from '@/data/store';
import type { Shop } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { colors } from '@/theme';

type Part = 'aadhaar' | 'pan' | 'bank';

/** The maker's three checks: Aadhaar (last 4 only), PAN and bank account. Sent to the Aangan team. */
export function KycForm({ shop }: { shop: Shop }) {
  const { t } = useT();
  const { actions } = useStore();
  const [kyc, setKyc] = useState<Kyc>(EMPTY_KYC);
  const [loaded, setLoaded] = useState(false);
  const [edit, setEdit] = useState<Record<Part, boolean>>({ aadhaar: false, pan: false, bank: false });
  const [f, setF] = useState<KycFields & { bankAccount2?: string }>({});
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [lookup, setLookup] = useState<{ code: string; name: string }>({ code: '', name: '' });

  useEffect(() => {
    let live = true;
    void loadKyc(shop.id).then((k) => {
      if (!live) return;
      setKyc(k);
      setLoaded(true);
      // Test site: a shop whose checks were sent before auto-approval existed gets approved on this visit.
      if (testSite) actions.kycSync(shop.id, k);
      // Open the parts that still need typing.
      setEdit({ aadhaar: k.aadhaarStatus === 'none' || k.aadhaarStatus === 'rejected', pan: k.panStatus === 'none' || k.panStatus === 'rejected', bank: k.bankStatus === 'none' || k.bankStatus === 'rejected' });
      setF({ aadhaarName: k.aadhaarName, panName: k.panName, bankHolder: k.bankHolder, bankIfsc: k.bankIfsc });
      if (k.bankIfsc) setLookup({ code: k.bankIfsc, name: k.bankBranch || '' });
    });
    return () => { live = false; };
    // Read again when the team's decision lands (badges or level change).
  }, [shop.id, shop.level, shop.idChecked, shop.panChecked, shop.bankChecked]);

  // Bank and branch name from the IFSC, so a typo shows up straight away.
  const code = (f.bankIfsc || '').toUpperCase();
  useEffect(() => {
    if (!RX.ifsc.test(code)) return;
    let live = true;
    void ifscLookup(code).then((b) => { if (live) setLookup({ code, name: b || '' }); });
    return () => { live = false; };
  }, [code]);
  const branch = lookup.code === code ? lookup.name : '';

  if (!loaded) return null;
  const set = (k: keyof typeof f) => (v: string) => { setF((x) => ({ ...x, [k]: v })); setErr(''); setNote(''); };
  const badge = (s: KycStatus) => <Badge label={t(`kycSt_${s}` as Key)} tone={s === 'verified' ? 'green' : s === 'rejected' ? 'red' : s === 'submitted' ? 'amber' : 'grey'} icon={s === 'verified' ? 'check' : undefined} />;

  const send = async () => {
    const out: KycFields = {};
    const name = (v?: string) => (v || '').trim();
    if (edit.aadhaar) {
      const last4 = (f.aadhaarLast4 || '').replace(/\s/g, '');
      if (RX.fullAadhaar.test(last4) || RX.fullAadhaar.test(f.aadhaarName || '')) return setErr(t('errFullAadhaar'));
      if (name(f.aadhaarName).length < 2) return setErr(t('errKycName'));
      if (!RX.last4.test(last4)) return setErr(t('errLast4'));
      out.aadhaarName = name(f.aadhaarName); out.aadhaarLast4 = last4;
    }
    if (edit.pan) {
      const pan = (f.pan || '').replace(/\s/g, '').toUpperCase();
      if (!RX.pan.test(pan)) return setErr(t('errPan'));
      if (name(f.panName).length < 2) return setErr(t('errKycName'));
      out.pan = pan; out.panName = name(f.panName);
    }
    if (edit.bank) {
      const acc = (f.bankAccount || '').replace(/\s/g, '');
      const ifsc = (f.bankIfsc || '').trim().toUpperCase();
      if (name(f.bankHolder).length < 2) return setErr(t('errKycName'));
      if (!RX.account.test(acc)) return setErr(t('errAccountNo'));
      if (acc !== (f.bankAccount2 || '').replace(/\s/g, '')) return setErr(t('errAccountMatch'));
      if (!RX.ifsc.test(ifsc)) return setErr(t('errIfsc'));
      out.bankHolder = name(f.bankHolder); out.bankAccount = acc; out.bankIfsc = ifsc; out.bankBranch = branch || undefined;
    }
    if (!Object.keys(out).length) return;
    setBusy(true);
    const res = await saveKyc(shop.id, out);
    setBusy(false);
    if (!res.ok) return setErr(res.error);
    setKyc(res.kyc);
    actions.kycSync(shop.id, res.kyc);
    setEdit({ aadhaar: res.kyc.aadhaarStatus === 'none', pan: res.kyc.panStatus === 'none', bank: res.kyc.bankStatus === 'none' });
    setF((x) => ({ ...x, aadhaarLast4: '', pan: '', bankAccount: '', bankAccount2: '' }));
    setNote(t('kycSaved'));
  };

  const head = (part: Part, title: string, status: KycStatus) => (
    <Row style={{ justifyContent: 'space-between' }}>
      <Txt v="bodyBold">{title}</Txt>
      <Row gap={10}>
        {!edit[part] && status !== 'none' && <TextLink label={t('kycChange')} onPress={() => setEdit((e) => ({ ...e, [part]: true }))} />}
        {badge(status)}
      </Row>
    </Row>
  );
  const summary = (lines: string[]) => <Txt v="small" color={colors.inkMuted}>{lines.filter(Boolean).join(' · ')}</Txt>;
  const anyEdit = edit.aadhaar || edit.pan || edit.bank;

  return (
    <View style={{ gap: 18 }}>
      {!!kyc.note && (kyc.aadhaarStatus === 'rejected' || kyc.panStatus === 'rejected' || kyc.bankStatus === 'rejected') && (
        <Notice tone="red" icon="flag" text={t('kycStaffNote', { note: kyc.note })} />
      )}

      <View style={{ gap: 8 }}>
        {head('aadhaar', t('kycAadhaar'), kyc.aadhaarStatus)}
        <Txt v="small" color={colors.inkMuted}>{t('kycAadhaarNote')}</Txt>
        {edit.aadhaar ? (
          <FieldRow>
            <Field label={t('kycAadhaarName')} value={f.aadhaarName || ''} onChangeText={set('aadhaarName')} autoComplete="name" />
            <Field label={t('kycAadhaarLast4')} value={f.aadhaarLast4 || ''} onChangeText={(v) => set('aadhaarLast4')(v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" maxLength={4} placeholder="1234" />
          </FieldRow>
        ) : summary([kyc.aadhaarName || '', kyc.aadhaarLast4 ? `XXXX XXXX ${kyc.aadhaarLast4}` : ''])}
      </View>

      <View style={{ gap: 8 }}>
        {head('pan', t('kycPan'), kyc.panStatus)}
        <Txt v="small" color={colors.inkMuted}>{t('kycPanNote')}</Txt>
        {edit.pan ? (
          <FieldRow>
            <Field label={t('kycPanNo')} value={f.pan || ''} onChangeText={(v) => set('pan')(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))} autoCapitalize="characters" maxLength={10} placeholder="ABCDE1234F" />
            <Field label={t('kycPanName')} value={f.panName || ''} onChangeText={set('panName')} />
          </FieldRow>
        ) : summary([kyc.panName || '', maskPan(kyc.pan)])}
      </View>

      <View style={{ gap: 8 }}>
        {head('bank', t('kycBank'), kyc.bankStatus)}
        <Txt v="small" color={colors.inkMuted}>{t('kycBankNote')}</Txt>
        {edit.bank ? (
          <>
            <Field label={t('kycHolder')} value={f.bankHolder || ''} onChangeText={set('bankHolder')} />
            <FieldRow>
              <Field label={t('kycAccount')} value={f.bankAccount || ''} onChangeText={(v) => set('bankAccount')(v.replace(/\D/g, '').slice(0, 18))} keyboardType="number-pad" secureTextEntry />
              <Field label={t('kycAccount2')} value={f.bankAccount2 || ''} onChangeText={(v) => set('bankAccount2')(v.replace(/\D/g, '').slice(0, 18))} keyboardType="number-pad" />
            </FieldRow>
            <Field label={t('kycIfsc')} value={f.bankIfsc || ''} onChangeText={(v) => set('bankIfsc')(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11))} autoCapitalize="characters" maxLength={11} placeholder="SBIN0001234" hint={branch || undefined} />
          </>
        ) : summary([kyc.bankHolder || '', maskAccount(kyc.bankAccount), kyc.bankBranch || kyc.bankIfsc || ''])}
      </View>

      {!!err && <Txt v="small" color={colors.danger}>{err}</Txt>}
      {!!note && <Notice tone="green" icon="check" text={note} />}
      {anyEdit && <Button label={t('kycSend')} icon="shield" onPress={send} busy={busy} style={{ alignSelf: 'flex-start' }} />}
      <Txt v="small" color={colors.inkMuted}>{t('kycPrivate')}</Txt>
    </View>
  );
}
