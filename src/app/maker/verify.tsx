import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { pickPhoto } from '@/components/photo';
import { KycForm } from '@/components/KycForm';
import { Badge, Button, Card, Notice, Row, Screen, Txt } from '@/components/ui';
import { completedCount, shopRating, useMe, useStore } from '@/data/store';
import { useT } from '@/i18n';
import { useWide } from '@/lib/wide';
import { colors, radius } from '@/theme';

// Three levels, each shown as a badge. Level 2 is Aadhaar (last 4 digits only), PAN and bank account,
// checked by the Aangan team (018). Aangan never stores full Aadhaar numbers.

export default function Verify() {
  const { first } = useLocalSearchParams<{ first?: string }>();
  const { state, actions } = useStore();
  const { myShop } = useMe();
  const { t } = useT();
  const [selfie, setSelfie] = useState(myShop?.selfie);
  const [work, setWork] = useState(myShop?.workspace);
  const [err, setErr] = useState('');
  const wide = useWide();
  if (!myShop) return null;

  const basicDone = myShop.level !== 'none';
  const level = myShop.level;
  const orders = completedCount(state, myShop.id);
  const rating = shopRating(state, myShop.id);

  const status = (done: boolean, waiting?: boolean) => done ? <Badge label={t('levelDone')} tone="green" icon="check" /> : waiting ? <Badge label={t('levelWaiting')} tone="amber" /> : <Badge label={t('levelLocked')} tone="grey" />;

  const level3 = (
      <Card style={level !== 'verified' ? { opacity: 0.55 } : undefined}>
        <Row style={{ justifyContent: 'space-between' }}><Txt v="h3">{t('level3')}</Txt>{status(myShop.trusted)}</Row>
        <Txt v="small" color={colors.inkMuted}>{t('level3Sub')}</Txt>
        <Txt v="small">{t('ordersCount', { n: `${orders}/10` })}{rating.count ? ` · ${rating.avg.toFixed(1)} ★` : ''}</Txt>
      </Card>
  );

  return (
    <Screen
      title={t('verifyTitle')}
      footer={first ? <Button label={t('continue')} onPress={() => router.replace('/sell')} /> : undefined}
      // Laptops: why it matters and the last level on the right; the two checks to do on the left.
      aside={wide ? <><Txt v="body" color={colors.inkMuted}>{t('verifySub')}</Txt>{level3}</> : undefined}
    >
      {!wide && <Txt v="body" color={colors.inkMuted}>{t('verifySub')}</Txt>}

      <Card>
        <Row style={{ justifyContent: 'space-between' }}><Txt v="h3">{t('level1')}</Txt>{status(basicDone)}</Row>
        <Txt v="small" color={colors.inkMuted}>{t('level1Sub')}</Txt>
        <Row gap={8}><Icon name="check" size={18} color={colors.success} /><Txt v="small">{t('phoneChecked')}</Txt></Row>
        <Row gap={12} style={{ alignItems: 'flex-start' }}>
          <PhotoBox label={t('selfie')} uri={selfie} onPick={async () => { const u = await pickPhoto(true); if (u) { setSelfie(u); setErr(''); } }} />
          <PhotoBox label={t('workspace')} uri={work} onPick={async () => { const u = await pickPhoto(false); if (u) { setWork(u); setErr(''); } }} />
        </Row>
        {!!err && <Txt v="small" color={colors.danger}>{err}</Txt>}
        {(!basicDone || selfie !== myShop.selfie || work !== myShop.workspace) && (
          <Button label={t('saveBasic')} small onPress={() => { if (!selfie || !work) return setErr(t('errPhotos')); actions.saveBasic(selfie, work); }} />
        )}
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}><Txt v="h3">{t('level2')}</Txt>{status(level === 'verified', level === 'pending')}</Row>
        <Txt v="small" color={colors.inkMuted}>{t('level2Sub')}</Txt>
        <KycForm shop={myShop} />
        {level === 'pending' && <Notice text={t('pendingNote')} icon="clock" />}
      </Card>

      {!wide && level3}
    </Screen>
  );
}

function PhotoBox({ label, uri, onPick }: { label: string; uri?: string; onPick: () => void }) {
  const wide = useWide();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPick} style={wide ? { width: 200, gap: 6 } : { flex: 1, gap: 6 }}>
      {uri ? (
        <Image source={{ uri }} style={{ width: '100%', aspectRatio: 1, borderRadius: radius.md }} />
      ) : (
        <View style={{ width: '100%', aspectRatio: 1, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.inkMuted, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ivory }}>
          <Icon name="camera" size={28} color={colors.inkMuted} />
        </View>
      )}
      <Txt v="small" center>{label}</Txt>
    </Pressable>
  );
}
