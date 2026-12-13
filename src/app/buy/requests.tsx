import { SignInGate } from '@/components/SignInGate';
import { router } from 'expo-router';
import { Badge, Button, Card, Empty, Row, Screen, Txt } from '@/components/ui';
import { useMe, useStore } from '@/data/store';
import { useT, type Key } from '@/i18n';
import { colors } from '@/theme';
import { useWide } from '@/lib/wide';
import { WebGate, WebRequests } from '@/components/web/WebAccount';

export default function Gated() {
  const { t } = useT();
  const { me } = useMe();
  // Laptops get a website page; phones keep this screen as it is.
  if (useWide()) return me ? <WebRequests /> : <WebGate title={t('myRequests')} text={t('gateRequests')} />;
  return <SignInGate title={t('myRequests')} text="gateRequests"><BuyerRequests /></SignInGate>;
}

function BuyerRequests() {
  const { state } = useStore();
  const { me } = useMe();
  const { t, L, dateLabel } = useT();
  const mine = Object.values(state.requests).filter((r) => r.buyerId === me?.id).sort((a, b) => b.createdAt - a.createdAt);

  return (
    <Screen title={t('myRequests')} back={false} right={<Button label={t('postRequest')} small icon="plus" onPress={() => router.push('/request/new')} style={{ marginRight: 8 }} />}>
      {!mine.length && <Empty icon="pen" text={t('noRequests')} action={<Button label={t('postRequest')} onPress={() => router.push('/request/new')} />} />}
      {mine.map((r) => (
        <Card key={r.id} onPress={() => router.push(`/request/${r.id}`)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Badge label={t(`reqStatus_${r.status}` as Key)} tone={r.status === 'open' ? 'amber' : r.status === 'accepted' ? 'green' : 'grey'} />
            <Txt v="smallBold" color={colors.saffronInk}>{t(r.quotes.length === 1 ? 'onePrice' : 'nPrices', { n: r.quotes.length })}</Txt>
          </Row>
          <Txt v="h3" numberOfLines={2}>{L(r.text)}</Txt>
          <Txt v="small" color={colors.inkMuted}>{t('reqBy')}: {dateLabel(r.date)}</Txt>
        </Card>
      ))}
    </Screen>
  );
}
