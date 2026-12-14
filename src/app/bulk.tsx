import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button, Card, Chip, ChipRow, Field, Notice, Screen, SidePanel, SideRow, SideSteps, Txt } from '@/components/ui';
import { addDays, dayKey, useMe, useStore } from '@/data/store';
import type { BulkEnquiry } from '@/data/types';
import { useT } from '@/i18n';
import { useWide } from '@/lib/wide';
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

  const wide = useWide();
  const mine = state.bulkEnquiries.filter((b) => b.fromId === me?.id);
  const send = () => { if (!org.trim()) return; actions.postBulkEnquiry({ org, qty, date, note }); setSent(true); };
  // Laptops: a summary of what will be sent, with the Send button, and how a bulk order goes.
  const aside = (
    <>
      {!sent && (
        <SidePanel title={t('bulkSummary')}>
          <SideRow label={t('bulkOrg')} value={org.trim()} />
          <SideRow label={t('bulkQty')} value={qty.trim()} />
          <SideRow label={t('reqBy')} value={dateLabel(date)} />
          <SideRow label={t('bulkNote')} value={note.trim()} />
          <View style={{ gap: 8, marginTop: 6 }}>
            <Button label={t('send')} disabled={!org.trim()} onPress={send} />
            {!org.trim() && <Txt v="small" color={colors.inkMuted} style={{ fontSize: 13 }}>{t('bulkOrgMissing')}</Txt>}
          </View>
        </SidePanel>
      )}
      <SidePanel tone="soft">
        <SideSteps items={[t('bulkStep1'), t('bulkStep2'), t('bulkStep3')]} />
      </SidePanel>
    </>
  );

  return (
    <Screen
      title={t('bulkTitle')}
      aside={aside}
      footer={!sent && !wide ? <Button label={t('send')} onPress={send} /> : undefined}
    >
      <Txt v="body" color={colors.inkMuted}>{t('bulkSub')}</Txt>
      {sent ? <Notice tone="green" icon="check" text={t('bulkSent')} /> : (
        <>
          {/* Laptops: the two short fields side by side. */}
          <View style={wide ? { flexDirection: 'row', gap: 20 } : { gap: 16 }}>
            <View style={wide ? { flex: 3 } : undefined}><Field label={t('bulkOrg')} value={org} onChangeText={setOrg} /></View>
            <View style={wide ? { flex: 2 } : undefined}><Field label={t('bulkQty')} value={qty} onChangeText={setQty} /></View>
          </View>
          <View style={{ gap: 10 }}>
            <Txt v="smallBold" style={wide ? { fontSize: 14 } : undefined}>{t('reqBy')}</Txt>
            <ChipRow>
              {Array.from({ length: 30 }, (_, i) => dayKey(addDays(i + 3))).map((d) => <Chip key={d} label={dateLabel(d)} selected={date === d} onPress={() => setDate(d)} />)}
            </ChipRow>
          </View>
          <Field label={t('bulkNote')} value={note} onChangeText={setNote} multiline />
        </>
      )}

      {mine.length > 0 && wide && (
        <View style={{ gap: 12, marginTop: 16 }}>
          <Txt v="h3">{t('bulkMyEnquiries')}</Txt>
          <View style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 12, overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', backgroundColor: '#F6F8F7', paddingHorizontal: 16, paddingVertical: 10, gap: 16 }}>
              {[t('bulkColEnquiry'), t('bulkQty'), t('reqBy'), t('bulkColStatus')].map((h, i) => (
                <Txt key={h} v="label" color={colors.inkMuted} style={{ flex: i === 0 ? 3 : 2, fontSize: 12 }}>{h}</Txt>
              ))}
            </View>
            {mine.map((b) => (
              <View key={b.id} style={{ flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 14, gap: 16, borderTopWidth: 1, borderColor: colors.line, alignItems: 'flex-start' }}>
                <View style={{ flex: 3, gap: 2 }}>
                  <Txt v="smallBold" style={{ fontSize: 15 }}>{b.org}</Txt>
                  {!!b.note && <Txt v="small" color={colors.inkMuted} style={{ fontSize: 13 }} numberOfLines={2}>{b.note}</Txt>}
                  {(b.makers || []).length > 0 && <Txt v="small" color={colors.inkMuted} style={{ fontSize: 13 }}>{`${t('bulkProposalMakers')}: ${(b.makers || []).map((m) => m.name + (m.qty ? ` (${m.qty})` : '')).join(', ')}`}</Txt>}
                </View>
                <Txt v="small" style={{ flex: 2, fontSize: 14 }}>{b.qty || '—'}</Txt>
                <Txt v="small" style={{ flex: 2, fontSize: 14 }}>{b.date ? dateLabel(b.date) : '—'}</Txt>
                <Txt v="smallBold" color={colors.saffronInk} style={{ flex: 2, fontSize: 14 }}>{statusLabel(t as never, b.status)}</Txt>
              </View>
            ))}
          </View>
        </View>
      )}

      {mine.length > 0 && !wide && (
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
