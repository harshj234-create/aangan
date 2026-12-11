import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, Field, Screen, Txt } from '@/components/ui';
import { LAUNCH_AREAS } from '@/config/launch';
import { useMe, useStore } from '@/data/store';
import { useT } from '@/i18n';
import { safeNext } from '@/lib/nav';
import { colors } from '@/theme';

const KNOWN: string[] = LAUNCH_AREAS.map((a) => a.en);

export default function AboutYou() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { actions } = useStore();
  const { me } = useMe();
  const { t, lang } = useT();
  const [name, setName] = useState(me?.name ?? '');
  const [area, setArea] = useState(me?.area ?? '');
  const [other, setOther] = useState(!!me?.area && !KNOWN.includes(me.area));
  const [err, setErr] = useState<{ name?: string; area?: string }>({});

  const save = () => {
    const e = { name: name.trim() ? undefined : t('errName'), area: area.trim() ? undefined : t('errArea') };
    setErr(e);
    if (e.name || e.area) return;
    actions.updateUser({ name: name.trim(), area: area.trim() });
    router.replace(safeNext(next) as never);
  };

  return (
    <Screen title="" back={false} footer={<Button label={t('continue')} onPress={save} />}>
      <Txt v="h1">{t('aboutYou')}</Txt>
      <Field label={t('yourName')} value={name} onChangeText={(v) => { setName(v); setErr({ ...err, name: undefined }); }} autoComplete="name" textContentType="name" error={err.name} autoFocus />
      <View style={{ gap: 8 }}>
        <Txt v="smallBold" color={colors.inkMuted}>{t('yourArea')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {LAUNCH_AREAS.map((a) => (
            <Chip key={a.en} label={lang === 'hi' ? a.hi : a.en} selected={!other && area === a.en} onPress={() => { setOther(false); setArea(a.en); setErr({ ...err, area: undefined }); }} />
          ))}
          <Chip label={t('areaOther')} selected={other} onPress={() => { setOther(true); setArea(''); }} />
        </View>
        {other && <Field value={area} onChangeText={(v) => { setArea(v); setErr({ ...err, area: undefined }); }} placeholder={t('areaPh')} accessibilityLabel={t('yourArea')} autoFocus />}
        {!!err.area && <Txt v="small" color={colors.danger}>{err.area}</Txt>}
      </View>
    </Screen>
  );
}
