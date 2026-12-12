import { useLocalSearchParams } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { LogoMark } from '@/components/Icon';
import { ThanksCard } from '@/components/ThanksCard';
import { Button, Divider, NotFound, Row, Screen, Txt } from '@/components/ui';
import { canSeeOrder, realId, useMe, useStore } from '@/data/store';
import { useT } from '@/i18n';
import { billHtml, type BillData } from '@/lib/bill';
import { colors, fonts } from '@/theme';

/** The order bill: Aangan's look, the maker's items and total, and a thank-you for word of mouth. */
export default function Bill() {
  const { id: linkId } = useLocalSearchParams<{ id: string }>();
  const id = realId(linkId);
  const { state } = useStore();
  const { me } = useMe();
  const { t, L, lang, locale, money } = useT();
  const [busy, setBusy] = useState(false);
  const o = state.orders[id];
  const shop = o && state.shops[o.shopId];
  if (!o || !shop || !me || !canSeeOrder(state, id, me.id)) return <Screen title={t('billTitle')}><NotFound icon="bag" /></Screen>;

  const buyer = state.users[o.buyerId];
  const buyerName = buyer?.name || o.guestName || '—';
  const firstName = L(shop.ownerName).split(' ')[0];
  // A bill carries a real date, not "today".
  const placed = new Date(o.createdAt).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  const data: BillData = {
    lang,
    title: t('billTitle'),
    no: o.no,
    noLabel: t('billNo'),
    date: placed,
    dateLabel: t('billDate'),
    fromLabel: t('billFrom'),
    shop: L(shop.name),
    shopSub: [L(shop.ownerName), L(shop.area), shop.fssai ? `FSSAI ${shop.fssai}` : ''].filter(Boolean).join(' · '),
    toLabel: t('billTo'),
    buyer: buyerName,
    buyerSub: `${new Date(o.date + 'T00:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'short' })} · ${t(o.slot)} · ${t(o.mode === 'pickup' ? 'modePickup' : 'modeDelivery')}`,
    lines: o.items.map((i) => ({ name: L(i.name), qty: i.qty, amount: money(i.price * i.qty) })),
    delivery: o.deliveryCharge > 0 ? { label: t('deliveryFee'), amount: money(o.deliveryCharge) } : undefined,
    totalLabel: t('total'),
    total: money(o.total),
    payment: o.paidAt ? t('billPaidOnline') : t('billPayDirect'),
    thanks: t('billThanks'),
    thanksSub: t('billThanksSub', { name: firstName }),
    spread: t('billSpread'),
    link: t('billLink'),
    note: t('billNote'),
  };

  const download = async () => {
    const html = billHtml(data);
    if (Platform.OS === 'web') {
      // A tab with just the bill, then the browser's print dialog (Save as PDF lives there).
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
      const w = window.open(url, '_blank');
      if (w) w.addEventListener('load', () => w.print());
      else {
        const a = document.createElement('a');
        a.href = url;
        a.download = `aangan-bill-${o.no}.html`;
        a.click();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return;
    }
    setBusy(true);
    try {
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `${t('billTitle')} ${o.no}` });
      else await Print.printAsync({ uri });
    } catch {
      // Closed the share sheet or no printer: nothing to do.
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title={t('billTitle')} footer={<Button label={t('downloadBill')} icon="download" busy={busy} onPress={download} />}>
      <View style={{ backgroundColor: colors.panel, borderRadius: 20, borderWidth: 1, borderColor: colors.line, padding: 22, gap: 18 }}>
        <Row style={{ alignItems: 'center', paddingBottom: 16, borderBottomWidth: 2, borderBottomColor: colors.emerald }}>
          <Row gap={8} style={{ flex: 1, alignItems: 'center' }}>
            <LogoMark size={34} />
            <Txt v="h2" color={colors.emerald} style={{ fontFamily: fonts.logo, letterSpacing: -0.5 }}>aangan</Txt>
          </Row>
          <View style={{ alignItems: 'flex-end' }}>
            <Txt v="small" color={colors.inkMuted}>{t('billTitle')} · {t('billNo')}</Txt>
            <Txt v="h3">{o.no}</Txt>
            <Txt v="small" color={colors.inkMuted}>{data.date}</Txt>
          </View>
        </Row>
        <Row gap={16} style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt v="small" color={colors.inkMuted}>{data.fromLabel}</Txt>
            <Txt v="bodyBold">{data.shop}</Txt>
            <Txt v="small" color={colors.inkMuted}>{data.shopSub}</Txt>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt v="small" color={colors.inkMuted}>{data.toLabel}</Txt>
            <Txt v="bodyBold">{data.buyer}</Txt>
            <Txt v="small" color={colors.inkMuted}>{data.buyerSub}</Txt>
          </View>
        </Row>
        <View style={{ gap: 10 }}>
          {data.lines.map((l, k) => (
            <Row key={k} gap={12}>
              <Txt v="body" style={{ flex: 1 }}>{l.qty > 1 ? `${l.qty} × ` : ''}{l.name}</Txt>
              <Txt v="body">{l.amount}</Txt>
            </Row>
          ))}
          {data.delivery && <Row gap={12}><Txt v="body" style={{ flex: 1 }}>{data.delivery.label}</Txt><Txt v="body">{data.delivery.amount}</Txt></Row>}
          <View style={{ height: 2, backgroundColor: colors.ink, marginTop: 4 }} />
          <Row gap={12}><Txt v="h3" style={{ flex: 1 }}>{data.totalLabel}</Txt><Txt v="h3">{data.total}</Txt></Row>
        </View>
        <View style={{ backgroundColor: colors.ivory2, borderRadius: 12, padding: 12 }}>
          <Txt v="small">{data.payment}</Txt>
        </View>
        <Divider />
        <ThanksCard order={o} shop={shop} title={data.thanks} body={data.thanksSub} />
        <Txt v="small" color={colors.inkMuted} style={{ textAlign: 'center' }}>{data.note}</Txt>
      </View>
    </Screen>
  );
}
