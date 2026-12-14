import { router, usePathname } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useMe, useStore } from '@/data/store';
import type { BuyerRequest, Order } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { Icon, type IconName } from '../Icon';
import { Avatar, Txt } from '../ui';
import { Btn, Hairline, Note, PAGE, Panel, Pill, Serif, Tag, W } from './look';
import { useW } from './words';

/** A laptop page: title row on top, the list on the left, a short side panel on the right. */
export function WebPage({ title, hi, sub, action, side, children }: { title: string; hi?: string; sub?: string; action?: ReactNode; side?: ReactNode; children: ReactNode }) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: W.bg }} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={[PAGE, { paddingTop: 36, paddingBottom: 64, gap: 28 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 20, paddingBottom: 22, borderBottomWidth: 1, borderColor: W.line }}>
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
              <Serif size={38}>{title}</Serif>
              {!!hi && <Txt v="body" color={W.muted}>{hi}</Txt>}
            </View>
            {!!sub && <Txt v="body" color={W.muted}>{sub}</Txt>}
          </View>
          {action}
        </View>
        <View style={{ flexDirection: 'row', gap: 40, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, minWidth: 0, gap: 14 }}>{children}</View>
          {side ? <View style={{ width: 320, gap: 16, position: 'sticky' as never, top: 24 }}>{side}</View> : null}
        </View>
      </View>
    </ScrollView>
  );
}

/** Nothing here yet: one plain line and the next step. */
export function WebEmpty({ icon, text, action }: { icon: IconName; text: string; action?: ReactNode }) {
  return (
    <View style={{ borderWidth: 1, borderColor: W.line, borderStyle: 'dashed', borderRadius: 14, paddingVertical: 56, paddingHorizontal: 24, alignItems: 'center', gap: 14 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: W.tint, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={24} color={W.green} /></View>
      <Txt v="body" color={W.muted} center style={{ maxWidth: 420 }}>{text}</Txt>
      {action}
    </View>
  );
}

/** Visitors on a laptop: what the page is for, and a sign-in button. */
export function WebGate({ title, text }: { title: string; text: string }) {
  const { t } = useT();
  const path = usePathname();
  return (
    <WebPage title={title}>
      <WebEmpty icon="user" text={text} action={<Btn label={t('signIn')} onPress={() => router.push({ pathname: '/sign-in', params: { next: path } })} />} />
    </WebPage>
  );
}

function HowItWorks() {
  const w = useW();
  return (
    <Panel style={{ backgroundColor: W.soft, borderColor: W.soft }}>
      <Txt v="smallBold">{w('howTitle')}</Txt>
      {[w('step1'), w('step2'), w('step3'), w('step4')].map((s, i) => (
        <View key={s} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
          <Txt v="smallBold" color={W.green} style={{ width: 24 }}>{`0${i + 1}`}</Txt>
          <Txt v="small" style={{ flex: 1 }}>{s}</Txt>
        </View>
      ))}
      <Hairline />
      <Note icon="shield" text={w('numberHidden')} />
      <Note icon="check" text={w('payMakerUpi')} />
    </Panel>
  );
}

const reqTone = (s: BuyerRequest['status']) => (s === 'open' ? 'gold' : s === 'accepted' ? 'green' : 'line') as 'gold' | 'green' | 'line';

/** My requests on a laptop: one row per request, with how many prices came in and the lowest one. */
export function WebRequests() {
  const { state } = useStore();
  const { me } = useMe();
  const { t, L, dateLabel, money } = useT();
  const w = useW();
  const [show, setShow] = useState<'all' | 'open' | 'done'>('all');
  const mine = Object.values(state.requests).filter((r) => r.buyerId === me?.id).sort((a, b) => b.createdAt - a.createdAt);
  const list = mine.filter((r) => show === 'all' || (show === 'open' ? r.status === 'open' : r.status !== 'open'));
  const roomy = useWindowDimensions().width >= 1100;
  const post = <Btn label={t('postRequest')} icon="plus" onPress={() => router.push('/request/new')} />;

  return (
    <WebPage title={t('myRequests')} hi="मेरी ज़रूरतें" sub={w('myRequestsSub')} action={mine.length ? post : undefined} side={<HowItWorks />}>
      {!mine.length ? (
        <WebEmpty icon="pen" text={t('noRequests')} action={post} />
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pill label={w('filterAll', { n: mine.length })} on={show === 'all'} onPress={() => setShow('all')} />
            <Pill label={w('filterOpen', { n: mine.filter((r) => r.status === 'open').length })} on={show === 'open'} onPress={() => setShow('open')} />
            <Pill label={w('filterDone', { n: mine.filter((r) => r.status !== 'open').length })} on={show === 'done'} onPress={() => setShow('done')} />
          </View>
          <View style={{ borderWidth: 1, borderColor: W.line, borderRadius: 12, overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', gap: 16, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: W.soft }}>
              <Txt v="label" color={W.muted} style={{ flex: 1 }}>{w('colRequest')}</Txt>
              {roomy && <Txt v="label" color={W.muted} style={{ width: 120 }}>{t('reqBy')}</Txt>}
              <Txt v="label" color={W.muted} style={{ width: 130 }}>{w('colPrices')}</Txt>
              <Txt v="label" color={W.muted} style={{ width: 110 }}>{w('colStatus')}</Txt>
            </View>
            {list.map((r, i) => {
              const low = r.quotes.length ? Math.min(...r.quotes.map((q) => q.price)) : 0;
              return (
                <Pressable key={r.id} accessibilityRole="link" onPress={() => router.push(`/request/${r.id}`)} style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({ flexDirection: 'row', gap: 16, alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderTopWidth: i ? 1 : 0, borderColor: W.line, backgroundColor: hovered ? W.soft : W.bg })}>
                  <View style={{ flex: 1, minWidth: 140, gap: 3 }}>
                    <Txt v="bodyBold" numberOfLines={2}>{L(r.text)}</Txt>
                    <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{[t(`cat_${r.category}` as Key), r.qty ? w('qtyN', { n: r.qty }) : '', r.budget ? w('budgetN', { amt: money(r.budget) }) : '', roomy ? '' : `${t('reqBy')}: ${dateLabel(r.date)}`].filter(Boolean).join(' · ')}</Txt>
                  </View>
                  {roomy && <Txt v="small" style={{ width: 120 }}>{dateLabel(r.date)}</Txt>}
                  <View style={{ width: 130, gap: 2 }}>
                    <Txt v="smallBold" color={r.quotes.length ? W.green : W.muted}>{t(r.quotes.length === 1 ? 'onePrice' : 'nPrices', { n: r.quotes.length })}</Txt>
                    {!!low && <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{w('lowestN', { amt: money(low) })}</Txt>}
                  </View>
                  <View style={{ width: 110, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Tag label={t(`reqStatus_${r.status}` as Key)} tone={reqTone(r.status)} />
                    <Icon name="chevron" size={16} color={W.muted} />
                  </View>
                </Pressable>
              );
            })}
            {!list.length && <Txt v="small" color={W.muted} style={{ padding: 20 }}>{w('nothingHere')}</Txt>}
          </View>
        </>
      )}
    </WebPage>
  );
}

const ACTIVE = ['placed', 'accepted', 'making', 'ready', 'delivered'];

function OrderRow({ o, first }: { o: Order; first: boolean }) {
  const { state } = useStore();
  const { t, L, money, dateLabel } = useT();
  const shop = state.shops[o.shopId];
  const items = o.items.map((i) => (i.qty > 1 ? `${i.qty} × ` : '') + L(i.name)).join(', ');
  const live = ACTIVE.includes(o.status);
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${L(shop?.name)}, ${items}`} onPress={() => router.push(`/order/${o.id}`)} style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({ flexDirection: 'row', gap: 16, alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderTopWidth: first ? 0 : 1, borderColor: W.line, backgroundColor: hovered ? W.soft : W.bg })}>
      <Avatar name={L(shop?.name)} photo={shop?.photo} tint={shop?.tint} size={48} />
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Txt v="bodyBold" numberOfLines={1}>{L(shop?.name)}</Txt>
        <Txt v="small" color={W.muted} numberOfLines={1} style={{ fontSize: 13 }}>{`${t('orderNo', { no: o.no })} · ${items}`}</Txt>
      </View>
      <View style={{ width: 170, gap: 2 }}>
        <Txt v="small">{dateLabel(o.date)}</Txt>
        <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{t(o.mode === 'pickup' ? 'pickup' : 'delivery')}</Txt>
      </View>
      <Txt v="bodyBold" style={{ width: 90, textAlign: 'right' }}>{money(o.total)}</Txt>
      <View style={{ width: 150, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
        <Tag label={t(`st_${o.status}` as Key)} tone={live ? 'gold' : o.status === 'completed' ? 'green' : 'line'} />
        <Icon name="chevron" size={16} color={W.muted} />
      </View>
    </Pressable>
  );
}

/** Orders on a laptop: what is still on the way first, then the past. */
export function WebOrders() {
  const { state } = useStore();
  const { me } = useMe();
  const { t } = useT();
  const w = useW();
  const mine = Object.values(state.orders).filter((o) => o.buyerId === me?.id).sort((a, b) => b.createdAt - a.createdAt);
  const active = mine.filter((o) => ACTIVE.includes(o.status));
  const past = mine.filter((o) => !ACTIVE.includes(o.status));
  const block = (title: string, list: Order[]) => (
    <View style={{ gap: 10 }}>
      <Txt v="smallBold" color={W.muted}>{`${title} · ${list.length}`}</Txt>
      <View style={{ borderWidth: 1, borderColor: W.line, borderRadius: 12, overflow: 'hidden' }}>
        {list.map((o, i) => <OrderRow key={o.id} o={o} first={!i} />)}
      </View>
    </View>
  );
  return (
    <WebPage
      title={t('myOrders')}
      hi="मेरे ऑर्डर"
      sub={w('ordersSub')}
      side={
        <Panel style={{ backgroundColor: W.soft, borderColor: W.soft }}>
          <Txt v="smallBold">{w('payingTitle')}</Txt>
          <Txt v="small" color={W.muted}>{w('payingText')}</Txt>
          <Hairline />
          <Btn kind="ghost" small icon="chat" label={w('chats')} onPress={() => router.push('/chats')} />
        </Panel>
      }
    >
      {!mine.length ? (
        <WebEmpty icon="bag" text={t('noOrders')} action={<Btn label={t('sendRequest')} onPress={() => router.push('/request/new')} />} />
      ) : (
        <>
          {!!active.length && block(t('active'), active)}
          {!!past.length && block(t('past'), past)}
        </>
      )}
    </WebPage>
  );
}
