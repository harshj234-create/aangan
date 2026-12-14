import { router } from 'expo-router';
import { View } from 'react-native';
import { testSite } from '@/config/launch';
import { orderBlock } from '@/data/store';
import type { Shop } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { PlanNotice } from './PlanNotice';
import { Button, Notice } from './ui';

/** Why a maker can't send a price yet, and the one place to go to fix it. Nothing when they can. */
export function QuoteBlocked({ shop }: { shop: Shop }) {
  const { t } = useT();
  const why = orderBlock(shop);
  if (!why) return null;
  if (why === 'subscribe') return <PlanNotice shop={shop} />;
  const pending = why === 'verify' && shop.level === 'pending';
  const text: Key = why === 'verify' ? (pending ? 'qbPending' : testSite ? 'qbVerifyTest' : 'qbVerify') : why === 'fssai' ? 'fssaiBlocks' : why === 'holiday' ? 'qbHoliday' : 'qbSuspended';
  const go: { label: Key; to: string } | null =
    why === 'verify' ? { label: pending ? 'qbSee' : 'verification', to: '/maker/verify' }
    : why === 'fssai' || why === 'holiday' ? { label: 'shopSettings', to: '/maker/settings' }
    : { label: 'qbSee', to: '/feedback' };
  return (
    <View style={{ gap: 8 }}>
      <Notice tone={pending ? 'green' : 'amber'} icon={pending ? 'clock' : 'shield'} text={t(text)} />
      {go && <Button label={t(go.label)} small kind={pending ? 'secondary' : 'primary'} onPress={() => router.push(go.to as never)} style={{ alignSelf: 'flex-start' }} />}
    </View>
  );
}
