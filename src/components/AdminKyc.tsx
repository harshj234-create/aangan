import { useState } from 'react';
import { View } from 'react-native';
import { Badge, Button, Field, Row, Txt } from '@/components/ui';
import { staffSetKyc, type Kyc, type KycStatus } from '@/data/kyc';
import { useStore } from '@/data/store';
import { useT, type Key } from '@/i18n';
import { colors } from '@/theme';

type Part = 'aadhaar' | 'pan' | 'bank';
const norm = (s?: string) => (s || '').toLowerCase().replace(/[^a-z]/g, '');

/** Staff view of one maker's three checks, with OK / Needs fix for each. Full details, staff only. */
export function AdminKyc({ shopId, kyc, onChange }: { shopId: string; kyc?: Kyc; onChange: (k: Kyc) => void }) {
  const { t } = useT();
  const { actions } = useStore();
  const [note, setNote] = useState('');
  if (!kyc) return <Txt v="small" color={colors.inkMuted}>{t('kycNothing')}</Txt>;

  const names = [kyc.aadhaarName, kyc.panName, kyc.bankHolder].filter(Boolean).map(norm);
  const differ = names.length > 1 && new Set(names).size > 1;
  const mark = async (part: Part, st: KycStatus) => {
    const k = await staffSetKyc(shopId, { [`${part}Status`]: st, ...(st === 'rejected' ? { note: note.trim() } : {}) });
    if (k) { onChange(k); actions.kycSync(shopId, k); }
  };
  const line = (part: Part, title: string, status: KycStatus, value: string) => (
    <View style={{ gap: 6, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#E3E8E5' }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt v="bodyBold">{title}</Txt>
        <Badge label={t(`kycSt_${status}` as Key)} tone={status === 'verified' ? 'green' : status === 'rejected' ? 'red' : status === 'submitted' ? 'amber' : 'grey'} />
      </Row>
      <Txt v="small">{value || '—'}</Txt>
      {status !== 'none' && (
        <Row gap={8}>
          <Button label={t('kycOk')} small icon="check" kind={status === 'verified' ? 'primary' : 'secondary'} onPress={() => mark(part, 'verified')} />
          <Button label={t('kycFix')} small kind="danger" onPress={() => mark(part, 'rejected')} />
        </Row>
      )}
    </View>
  );
  return (
    <View style={{ gap: 4 }}>
      {differ && <Badge label={t('kycNamesDiffer')} tone="amber" />}
      {line('aadhaar', t('kycAadhaar'), kyc.aadhaarStatus, [kyc.aadhaarName, kyc.aadhaarLast4 && `XXXX XXXX ${kyc.aadhaarLast4}`].filter(Boolean).join(' · '))}
      {line('pan', t('kycPan'), kyc.panStatus, [kyc.panName, kyc.pan].filter(Boolean).join(' · '))}
      {line('bank', t('kycBank'), kyc.bankStatus, [kyc.bankHolder, kyc.bankAccount, kyc.bankIfsc, kyc.bankBranch].filter(Boolean).join(' · '))}
      <Field label={t('kycNotePh')} value={note} onChangeText={setNote} />
    </View>
  );
}
