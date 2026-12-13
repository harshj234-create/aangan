import { SignInGate } from '@/components/SignInGate';
import { router } from 'expo-router';
import { OrderCard } from '@/components/shop';
import { Button, Empty, Screen, SectionTitle } from '@/components/ui';
import { useMe, useStore } from '@/data/store';
import { useT } from '@/i18n';
import { useWide } from '@/lib/wide';
import { WebGate, WebOrders } from '@/components/web/WebAccount';

const ACTIVE = ['placed', 'accepted', 'making', 'ready', 'delivered'];

export default function Gated() {
  const { t } = useT();
  const { me } = useMe();
  // Laptops get a website page; phones keep this screen as it is.
  if (useWide()) return me ? <WebOrders /> : <WebGate title={t('myOrders')} text={t('gateOrders')} />;
  return <SignInGate title={t('myOrders')} text="gateOrders"><BuyerOrders /></SignInGate>;
}

function BuyerOrders() {
  const { state } = useStore();
  const { me } = useMe();
  const { t } = useT();
  const mine = Object.values(state.orders).filter((o) => o.buyerId === me?.id).sort((a, b) => b.createdAt - a.createdAt);
  const active = mine.filter((o) => ACTIVE.includes(o.status));
  const past = mine.filter((o) => !ACTIVE.includes(o.status));

  return (
    <Screen title={t('myOrders')} back={false}>
      {!mine.length && <Empty icon="bag" text={t('noOrders')} action={<Button label={t('tabHome')} small onPress={() => router.navigate('/buy')} />} />}
      {!!active.length && <SectionTitle title={t('active')} />}
      {active.map((o) => <OrderCard key={o.id} order={o} as="buyer" />)}
      {!!past.length && <SectionTitle title={t('past')} />}
      {past.map((o) => <OrderCard key={o.id} order={o} as="buyer" />)}
    </Screen>
  );
}
