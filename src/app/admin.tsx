import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, ScrollView, View, Platform } from 'react-native';
import { AdminKyc } from '@/components/AdminKyc';
import { StatusBadge } from '@/components/shop';
import { loadKycFor, type Kyc } from '@/data/kyc';
import { Avatar, Badge, Button, Card, Chip, Empty, Notice, Row, Screen, SectionTitle, Txt, ChipRow } from '@/components/ui';
import { completedCount, FOOD, isAdminUser, shopRating, trustedEligible, useMe, useStore } from '@/data/store';
import { useT, type Key } from '@/i18n';
import { colors, radius } from '@/theme';

// For the Aangan team: approve makers, see orders, handle reports, read feedback.
// In the real app this is a separate web page with its own sign-in.
// Demo gate: only ADMIN_PHONES (e.g. 9999999999) can open this screen.

type Tab = 'makers' | 'orders' | 'reports' | 'feedback';

export default function Admin() {
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, L, money, dateLabel, ago } = useT();
  const [tab, setTab] = useState<Tab>('makers');
  const [kyc, setKyc] = useState<Record<string, Kyc>>({});
  const staff = isAdminUser(me);
  const waitingIds = staff ? Object.values(state.shops).filter((s) => s.level === 'pending').map((s) => s.id).sort().join(',') : '';
  // ID and bank details for the makers waiting, read fresh from the server (staff only).
  useEffect(() => { if (waitingIds) void loadKycFor(waitingIds.split(',')).then(setKyc); }, [waitingIds]);
  if (!isAdminUser(me)) return <Redirect href="/buy/account" />;
  const shops = Object.values(state.shops).sort((a, b) => b.createdAt - a.createdAt);
  const waiting = shops.filter((s) => s.level === 'pending');
  const trustReady = shops.filter((s) => s.level === 'verified' && !s.trusted && trustedEligible(state, s.id));
  const reports = state.reports.filter((r) => r.status === 'open').sort((a, b) => b.at - a.at);
  const orders = Object.values(state.orders).sort((a, b) => b.createdAt - a.createdAt).slice(0, 60);

  const targetName = (type: string, id: string) => {
    if (type === 'shop') return L(state.shops[id]?.name);
    const o = state.orders[id];
    if (o) return `${t('orderNo', { no: o.no })} · ${L(state.shops[o.shopId]?.name)}`;
    if (id.startsWith('ask:')) return L(state.shops[id.split(':')[1]]?.name);
    return id;
  };
  // Staff tick once the name on the UPI ID matches the maker's checked bank account (021). Only then a Pay button.
  const upiTick = (s: (typeof shops)[number]) => !!s.upiVpa && (
    <Row gap={10} style={{ alignItems: 'center' }}>
      <Txt v="small" style={{ flex: 1 }}>UPI {s.upiVpa}</Txt>
      <Button label={s.upiChecked ? t('upiUncheckBtn') : t('upiCheckBtn')} small kind={s.upiChecked ? 'ghost' : 'secondary'} onPress={() => actions.setUpiChecked(s.id, !s.upiChecked)} />
    </Row>
  );
  const shopIdFor = (type: string, id: string) => (type === 'shop' ? id : state.orders[id]?.shopId ?? (id.startsWith('ask:') ? id.split(':')[1] : undefined));

  return (
    <Screen title={t('adminTitle')} layout="full">
      <Notice tone="amber" text={t('adminNote')} />
      <ChipRow>
        <Chip label={`${t('a_makers')}${waiting.length ? ' · ' + waiting.length : ''}`} selected={tab === 'makers'} onPress={() => setTab('makers')} />
        <Chip label={t('a_orders')} selected={tab === 'orders'} onPress={() => setTab('orders')} />
        <Chip label={`${t('a_reports')}${reports.length ? ' · ' + reports.length : ''}`} selected={tab === 'reports'} onPress={() => setTab('reports')} />
        <Chip label={t('a_feedback')} selected={tab === 'feedback'} onPress={() => setTab('feedback')} />
      </ChipRow>

      {tab === 'makers' && (
        <>
          <SectionTitle title={t('waitingApproval')} />
          {!waiting.length && <Txt v="body" color={colors.inkMuted}>{t('noneWaiting')}</Txt>}
          {waiting.map((s) => (
            <Card key={s.id}>
              <Txt v="h3">{L(s.name)}</Txt>
              <Txt v="small" color={colors.inkMuted}>{L(s.ownerName)} · {L(s.area)} · {t(`cat_${s.category}` as Key)}</Txt>
              <Row gap={10}>
                {[s.selfie, s.workspace].map((u, i) => u ? <Image key={i} source={{ uri: u }} style={{ width: 96, height: 96, borderRadius: radius.md }} /> : null)}
              </Row>
              <AdminKyc shopId={s.id} kyc={kyc[s.id]} onChange={(k) => setKyc((m) => ({ ...m, [s.id]: k }))} />
              {!!s.fssai && FOOD.includes(s.category) && (
                <Row gap={10} style={{ alignItems: 'center' }}>
                  <Txt v="small" style={{ flex: 1 }}>FSSAI {s.fssai}</Txt>
                  <Button label={s.fssaiChecked ? t('fssaiUncheckBtn') : t('fssaiCheckBtn')} small kind={s.fssaiChecked ? 'ghost' : 'secondary'} onPress={() => actions.setFssaiChecked(s.id, !s.fssaiChecked)} />
                </Row>
              )}
              {upiTick(s)}
              {!(s.idChecked && s.panChecked && s.bankChecked) && !s.demo && <Txt v="small" color={colors.inkMuted}>{t('kycApproveNeeds')}</Txt>}
              <Row gap={10}>
                <Button label={t('sendBack')} kind="danger" small onPress={() => actions.sendBack(s.id)} style={{ flex: 1 }} />
                <Button label={t('approve')} small icon="check" disabled={!(s.idChecked && s.panChecked && s.bankChecked) && !s.demo} onPress={() => actions.approveShop(s.id)} style={{ flex: 1 }} />
              </Row>
            </Card>
          ))}

          {!!trustReady.length && <SectionTitle title={t('trustedReady')} />}
          {trustReady.map((s) => {
            const r = shopRating(state, s.id);
            return (
              <Card key={s.id}>
                <Txt v="h3">{L(s.name)}</Txt>
                <Txt v="small" color={colors.inkMuted}>{t('ordersCount', { n: completedCount(state, s.id) })} · {r.avg.toFixed(1)} ★</Txt>
                <Button label={t('markTrusted')} small icon="shield" onPress={() => actions.setTrusted(s.id, true)} style={{ alignSelf: 'flex-start' }} />
              </Card>
            );
          })}

          <SectionTitle title={t('allMakers')} />
          {shops.map((s) => (
            <Card key={s.id}>
              <Row gap={12}>
                <Avatar name={L(s.name)} tint={s.tint} photo={s.photo} size={44} />
                <View style={{ flex: 1 }}>
                  <Txt v="bodyBold" numberOfLines={1}>{L(s.name)}</Txt>
                  <Txt v="small" color={colors.inkMuted}>{t(`level_${s.level}` as Key)}{s.trusted ? ' · ' + t('trustedMaker') : ''} · {t('ordersCount', { n: completedCount(state, s.id) })}{s.demo ? ' · ' + t('sample') : ''}</Txt>
                </View>
                {s.suspended && <Badge label={t('suspended')} tone="red" />}
              </Row>
              {upiTick(s)}
              <Row gap={10}>
                <Button label={t('viewAsBuyer')} kind="secondary" small onPress={() => router.push(`/shop/${s.id}`)} style={{ flex: 1 }} />
                <Button label={s.suspended ? t('unsuspend') : t('suspend')} kind={s.suspended ? 'primary' : 'danger'} small onPress={() => actions.setSuspended(s.id, !s.suspended)} style={{ flex: 1 }} />
              </Row>
            </Card>
          ))}
        </>
      )}

      {tab === 'orders' && (orders.length ? orders.map((o) => (
        <Card key={o.id} onPress={() => router.push(`/order/${o.id}`)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt v="smallBold">{o.no}</Txt>
            <StatusBadge status={o.status} />
          </Row>
          <Txt v="small" color={colors.inkMuted}>{L(state.shops[o.shopId]?.name)} ← {state.users[o.buyerId]?.name} · {dateLabel(o.date)} · {money(o.total)}</Txt>
        </Card>
      )) : <Empty icon="bag" text={t('noOrders')} />)}

      {tab === 'reports' && (reports.length ? reports.map((r) => {
        const sid = shopIdFor(r.type, r.targetId);
        return (
          <Card key={r.id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Badge label={t(`r_${r.reason}` as Key)} tone="red" />
              <Txt v="small" color={colors.inkMuted}>{ago(r.at)}</Txt>
            </Row>
            <Txt v="bodyBold">{targetName(r.type, r.targetId)}</Txt>
            {!!r.note && <Txt v="body">{r.note}</Txt>}
            <Txt v="small" color={colors.inkMuted}>{state.users[r.byId]?.name || r.byId}</Txt>
            <Row gap={10}>
              {sid && <Button label={state.shops[sid]?.suspended ? t('unsuspend') : t('suspend')} kind="danger" small onPress={() => actions.setSuspended(sid, !state.shops[sid]?.suspended)} style={{ flex: 1 }} />}
              <Button label={t('resolve')} small icon="check" onPress={() => actions.resolveReport(r.id)} style={{ flex: 1 }} />
            </Row>
          </Card>
        );
      }) : <Empty icon="flag" text={t('noReports')} />)}

      {tab === 'feedback' && (state.feedback.length ? [...state.feedback].reverse().map((f) => (
        <Card key={f.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt v="smallBold">{state.users[f.byId]?.name || f.byId}</Txt>
            <Txt v="small" color={colors.inkMuted}>{ago(f.at)}</Txt>
          </Row>
          <Txt v="body">{f.text}</Txt>
        </Card>
      )) : <Empty icon="chat" text={t('noFeedback')} />)}
    </Screen>
  );
}
