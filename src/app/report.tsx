import { goBack } from '@/lib/nav';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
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

  return (
    <Screen
      title={t('reportTitle')}
      aside={<SidePanel tone="soft"><SideNote icon="shield" text={t('reportWhere')} /><SideNote icon="info" text={t('chatHidden')} /></SidePanel>}
      footer={sent ? <Button label={t('done')} onPress={() => goBack()} /> : <Button label={t('send')} disabled={!reason} onPress={() => { actions.report({ type, targetId: id, reason, note: note.trim() || undefined }); setSent(true); }} />}
    >
      {sent ? <Notice tone="green" icon="check" text={t('reportSent')} /> : (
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
