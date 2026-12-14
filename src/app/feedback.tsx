import { goBack } from '@/lib/nav';
import { router } from 'expo-router';
import { useState } from 'react';
import { Button, Field, Notice, Screen, SideNote, SidePanel } from '@/components/ui';
import { useStore } from '@/data/store';
import { useT } from '@/i18n';

export default function FeedbackScreen() {
  const { actions } = useStore();
  const { t } = useT();
  const [text, setText] = useState('');
  const [sent, setSent] = useState(false);
  return (
    <Screen
      title={t('feedbackTitle')}
      aside={<SidePanel tone="soft"><SideNote icon="chat" text={t('feedbackWhere')} /></SidePanel>}
      footer={sent ? <Button label={t('done')} onPress={() => goBack()} /> : <Button label={t('send')} disabled={!text.trim()} onPress={() => { actions.sendFeedback({ kind: 'app', text: text.trim() }); setSent(true); }} />}
    >
      {sent ? <Notice tone="green" icon="check" text={t('feedbackThanks')} /> : <Field label={t('feedbackPh')} value={text} onChangeText={setText} multiline autoFocus hint={t('voiceTip')} style={{ minHeight: 180 }} />}
    </Screen>
  );
}
