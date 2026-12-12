import { useEffect, useState } from 'react';
import { ScrollView, View, Platform } from 'react-native';
import { Button, Card, Chip, Field, Notice, Screen, Txt } from '@/components/ui';
import { addDays, dayKey, useMe, useStore } from '@/data/store';
import type { BulkEnquiry } from '@/data/types';
import { useT } from '@/i18n';
import { colors } from '@/theme';

function statusLabel(t: (k: string, p?: Record<string, string>) => string, s: BulkEnquiry['status']) {
  const map: Record<BulkEnquiry['status'], string> = {
    new: t('bulkStatusNew'),
    proposal: t('bulkStatusProposal'),
    approved: t('bulkStatusApproved'),
    production: t('bulkStatusProduction'),
    delivered: t('bulkStatusDelivered'),
    invoiced: t('bulkStatusInvoiced'),
  };
  return map[s] || s;
}

export default function BulkEnquiryScreen() {
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, dateLabel } = useT();
  const [org, setOrg] = useState('');
  const [qty, setQty] = useState('');
  const [date, setDate] = useState(dayKey(addDays(7)));
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    void actions.refreshMyBulk?.();
  }, [actions]);

  const mine = state.bulkEnquiries.filter((b) => b.fromId === me?.id);

  return (
    <Screen
      title={t('bulkTitle')}
      footer={!sent ? <Button label={t('send')} onPress={() => { if (!org.trim()) return; actions.postBulkEnquiry({ org, qty, date, note }); setSent(true); }} /> : undefined}
    >
      <Txt v="body" color={colors.inkMuted}>{t('bulkSub')}</Txt>
      {sent ? <Notice tone="green" icon="check" text={t('bulkSent')} /> : (
        <>
          <Field label={t('bulkOrg')} value={org} onChangeText={setOrg} />
          <Field label={t('bulkQty')} value={qty} onChangeText={setQty} />
          <View style={{ gap: 10 }}>
            <Txt v="smallBold">{t('reqBy')}</Txt>
            <ScrollView horizontal showsHorizontalScrollIndicator={Platform.OS === 'web'} contentContainerStyle={{ gap: 8 }}>
              {Array.from({ length: 30 }, (_, i) => dayKey(addDays(i + 3))).map((d) => <Chip key={d} label={dateLabel(d)} selected={date === d} onPress={() => setDate(d)} />)}
            </ScrollView>
          </View>
          <Field label={t('bulkNote')} value={note} onChangeText={setNote} multiline />
        </>
      )}

      {mine.length > 0 && (
        <View style={{ gap: 12, marginTop: 8 }}>
          <Txt v="h3">{t('bulkMyEnquiries')}</Txt>
          {mine.map((b) => (
            <Card key={b.id}>
              <Txt v="smallBold" color={colors.saffronInk}>{statusLabel(t as never, b.status)}</Txt>
              <Txt v="h3">{b.org}</Txt>
              <Txt v="body" color={colors.inkMuted}>{b.qty}{b.date ? ` · ${dateLabel(b.date)}` : ''}</Txt>
              {!!b.note && <Txt v="small" color={colors.inkMuted}>{b.note}</Txt>}
              {(b.status === 'proposal' || b.status === 'approved' || (b.makers && b.makers.length > 0)) && (
                <View style={{ marginTop: 8, gap: 4 }}>
                  <Txt v="smallBold">{t('bulkProposalMakers')}</Txt>
                  {(b.makers || []).map((m) => (
                    <Txt key={m.shopId} v="small" color={colors.inkMuted}>{m.name}{m.qty ? ` — ${m.qty}` : ''}</Txt>
                  ))}
                  {!b.makers?.length && <Txt v="small" color={colors.inkMuted}>{t('bulkProposalPending')}</Txt>}
                </View>
              )}
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}
