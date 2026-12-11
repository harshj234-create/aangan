import { router } from 'expo-router';
import { useState } from 'react';
import { Button, Field, Screen, Txt } from '@/components/ui';
import { useMe, useStore } from '@/data/store';
import { useT } from '@/i18n';

export default function AboutYou() {
  const { actions } = useStore();
  const { me } = useMe();
  const { t } = useT();
  const [name, setName] = useState(me?.name ?? '');
  const [area, setArea] = useState(me?.area ?? '');
  const [err, setErr] = useState<{ name?: string; area?: string }>({});

  const save = () => {
    const e = { name: name.trim() ? undefined : t('errName'), area: area.trim() ? undefined : t('errArea') };
    setErr(e);
    if (e.name || e.area) return;
    actions.updateUser({ name: name.trim(), area: area.trim() });
    router.replace('/');
  };

  return (
    <Screen title="" back={false} footer={<Button label={t('continue')} onPress={save} />}>
      <Txt v="h1">{t('aboutYou')}</Txt>
      <Field label={t('yourName')} value={name} onChangeText={(v) => { setName(v); setErr({ ...err, name: undefined }); }} autoComplete="name" error={err.name} />
      <Field label={t('yourArea')} value={area} onChangeText={(v) => { setArea(v); setErr({ ...err, area: undefined }); }} placeholder={t('areaPh')} error={err.area} />
    </Screen>
  );
}
