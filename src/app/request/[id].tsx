import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { AcceptQuoteSheet } from '@/components/AcceptQuote';
import { RatingLine, ShopBadges } from '@/components/shop';
import { Avatar, Badge, Button, Card, NotFound, Notice, Row, Screen, SectionTitle, Txt } from '@/components/ui';
import { foodAskOnly, threadIdFor, useMe, useStore, realId } from '@/data/store';
import { useT, type Key } from '@/i18n';
import { colors } from '@/theme';
import { WebRequest } from '@/components/web/WebRequest';
import { useWide } from '@/lib/wide';

export default function RequestDetail() {
  const { id: linkId } = useLocalSearchParams<{ id: string }>();
  const id = realId(linkId);
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, L, money, dateLabel, ago } = useT();
  const r = state.requests[id];
  const wide = useWide();
  const [accepting, setAccepting] = useState<string | null>(null);
  if (r && wide) return <WebRequest r={r} />;
  if (!r) return <Screen title={t('myRequests')}><NotFound icon="pen" /></Screen>;
  const quotes = [...r.quotes].sort((a, b) => a.price - b.price);

  return (
    <Screen title={t('myRequests')}>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Badge label={t(`cat_${r.category}` as Key)} tone="grey" />
          <Badge label={t(`reqStatus_${r.status}` as Key)} tone={r.status === 'open' ? 'amber' : r.status === 'accepted' ? 'green' : 'grey'} />
        </Row>
        <Txt v="h2">{L(r.text)}</Txt>
        <Txt v="small" color={colors.inkMuted}>
          {[r.qty ? `${t('reqQty')} ${r.qty}` : '', `${t('reqBy')}: ${dateLabel(r.date)}`, r.budget ? `${t('budgetLabel')} ${money(r.budget)}` : ''].filter(Boolean).join(' · ')}
        </Txt>
        <Txt v="small" color={colors.inkMuted}>{ago(r.createdAt)}</Txt>
      </Card>

      <SectionTitle title={t('quotes')} />
      {quotes.length > 1 && (
        <Card>
          <Txt v="smallBold">{t('compareQuotes')}</Txt>
          {quotes.map((q) => {
            const shop = state.shops[q.shopId];
            if (!shop) return null;
            return (
              <Row key={q.id} style={{ justifyContent: 'space-between' }}>
                <Txt v="small" style={{ flex: 1 }} numberOfLines={1}>{L(shop.name)}</Txt>
                <Txt v="smallBold">{money(q.price)}</Txt>
                <Txt v="small" color={colors.inkMuted}> {dateLabel(q.readyBy)}</Txt>
              </Row>
            );
          })}
        </Card>
      )}
      {!quotes.length && <Notice text={t('quotesWaiting')} icon="clock" />}
      {quotes.map((q) => {
        const shop = state.shops[q.shopId];
        if (!shop) return null;
        const chosen = r.acceptedQuoteId === q.id;
        return (
          <Card key={q.id} style={chosen ? { borderWidth: 2, borderColor: colors.emerald } : undefined}>
            <Row gap={12} style={{ alignItems: 'flex-start' }}>
              <Avatar name={L(shop.name)} photo={shop.photo} tint={shop.tint} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt v="h3">{L(shop.name)}</Txt>
                <RatingLine shopId={shop.id} />
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Txt v="h2" color={colors.saffronInk}>{money(q.price)}</Txt>
                {!!r.qty && <Txt v="small" color={colors.inkMuted}>{t('priceForAll', { n: r.qty })}</Txt>}
              </View>
            </Row>
            {q.prevPrice != null && q.prevPrice !== q.price && <Txt v="small" color={colors.inkMuted}>{t('priceChangedFrom', { p: money(q.prevPrice) })}</Txt>}
            <ShopBadges shop={shop} />
            {!!L(q.note) && <Txt v="body">{L(q.note)}</Txt>}
            <Txt v="small" color={q.readyBy > r.date ? colors.saffronInk : colors.inkMuted}>{t('readyBy', { date: dateLabel(q.readyBy) })}{q.readyBy > r.date ? ` · ${t('afterYourDate')}` : ''}</Txt>
            <Row gap={10}>
              <Button
                label={t('askShort')}
                kind="secondary"
                small
                icon="chat"
                onPress={() => me && router.push(`/chat/${encodeURIComponent(threadIdFor(shop.id, me.id))}`)}
                style={{ flex: 1 }}
              />
              {r.status === 'open' && !foodAskOnly(shop) && (
                <Button
                  label={t('accept')}
                  small
                  icon="check"
                  onPress={() => setAccepting(q.id)}
                  style={{ flex: 1 }}
                />
              )}
              {chosen && r.orderId && <Button label={t('viewTheOrder')} small onPress={() => router.push(`/order/${r.orderId}`)} style={{ flex: 1 }} />}
            </Row>
          </Card>
        );
      })}
      {r.status === 'open' && <Button label={t('closeRequest')} kind="ghost" small onPress={() => actions.closeRequest(r.id)} />}
      <Notice text={t('payDirect')} />
      {accepting && <AcceptQuoteSheet r={r} q={r.quotes.find((x) => x.id === accepting) ?? null} onClose={() => setAccepting(null)} />}
    </Screen>
  );
}
