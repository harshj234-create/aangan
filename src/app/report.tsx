import { goBack } from '@/lib/nav';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, Field, Notice, Row, Screen, SideNote, SidePanel, Txt } from '@/components/ui';
import { useStore } from '@/data/store';
import type { Report as R } from '@/data/types';
import { useT, type Key } from '@/i18n';

const REASONS = ['fake', 'reseller', 'unsafe', 'rude', 'noshow', 'other'];

export default function Report() {
  const { type, id } = useLocalSearchParams<{ type: R['type']; id: string }>();
  const { actions } = useStore();
  const { t } = useT();
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);
  const [ticket, setTicket] = useState<string | null>(null);
  const send = async () => {
    setSent(true);
    setTicket(await actions.report({ type, targetId: id, reason, note: note.trim() || undefined }));
  };

  return (
    <Screen
      title={t('reportTitle')}
      aside={<SidePanel tone="soft"><SideNote icon="shield" text={t('reportWhere')} /><SideNote icon="info" text={t('chatHidden')} /></SidePanel>}
      footer={sent ? <Button label={t('done')} onPress={() => goBack()} /> : <Button label={t('send')} disabled={!reason} onPress={() => void send()} />}
    >
      {sent ? (
        <View style={{ gap: 12 }}>
          {!!ticket && <Txt v="h2" style={{ userSelect: 'text' } as object}>{t('complaintNo', { no: ticket })}</Txt>}
          <Notice tone="green" icon="check" text={t('complaintReply')} />
        </View>
      ) : (
        <>
          <Txt v="h2">{t('reportWhy')}</Txt>
          <Row gap={8} wrap>
            {REASONS.map((r) => <Chip key={r} label={t(`r_${r}` as Key)} selected={reason === r} onPress={() => setReason(r)} />)}
          </Row>
          <Field label={`${t('reportNote')} (${t('optional')})`} value={note} onChangeText={setNote} multiline />
        </>
      )}
    </Screen>
  );
}
