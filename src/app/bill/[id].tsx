import { useLocalSearchParams } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { LogoMark } from '@/components/Icon';
import { ThanksCard } from '@/components/ThanksCard';
import { Button, NotFound, Notice, Row, Screen, Txt } from '@/components/ui';
import { canSeeOrder, realId, useMe, useStore } from '@/data/store';
import { useT } from '@/i18n';
import { billHtml, rupeesInWords, type BillData } from '@/lib/bill';
import { useWide } from '@/lib/wide';
import type { Key } from '@/i18n';
import { colors, fonts } from '@/theme';

/** The order bill: Aangan's look, the maker's items and total, and a thank-you for word of mouth. */
export default function Bill() {
  const { id: linkId } = useLocalSearchParams<{ id: string }>();
  const id = realId(linkId);
  const { state } = useStore();
  const { me } = useMe();
  const { t, L, lang, locale, money } = useT();
  const [busy, setBusy] = useState(false);
  const wide = useWide();
  const o = state.orders[id];
  const shop = o && state.shops[o.shopId];
  if (!o || !shop || !me || !canSeeOrder(state, id, me.id)) return <Screen title={t('billTitle')}><NotFound icon="bag" /></Screen>;
  // No bill for an order that never went ahead, so it can't be shown as proof of a purchase.
  if (['declined', 'cancelled', 'expired'].includes(o.status)) return <Screen title={t('billTitle')}><Notice icon="info" text={t('noBillStopped')} /></Screen>;

  const buyer = state.users[o.buyerId];
  const isMaker = shop.ownerId === me.id;
  const W = wide ? { n: 32, qty: 48, rate: 90, amt: 100 } : { n: 22, qty: 34, rate: 58, amt: 66 };
  const firstName = L(shop.ownerName).split(' ')[0];
  const day = (d: Date, year = true) => d.toLocaleDateString(locale, { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) });
  const time = (d: Date) => d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
  const placedAt = new Date(o.createdAt);
  const early = o.status === 'placed';
  // Addresses follow the order page: the maker sees the buyer's address, and the buyer the pickup address, only once accepted.
  const buyerAddress = o.mode === 'delivery' && o.address && !(isMaker && early) ? o.address : '';
  const pickupAddress = !early && shop.pickupAddress ? shop.pickupAddress : '';
  const itemsSum = o.items.reduce((a, i) => a + i.price * i.qty, 0);
  const data: BillData = {
    lang,
    title: t('billTitle'),
    noLabel: t('billNo'),
    no: o.no,
    dateLabel: t('billDate'),
    date: day(placedAt),
    seller: {
      label: t('billSeller'),
      name: L(shop.name),
      lines: [L(shop.ownerName), pickupAddress || L(shop.area), shop.fssai ? `FSSAI ${shop.fssai}` : '', shop.level === 'verified' ? t('billVerified') : ''].filter(Boolean),
    },
    buyer: { label: t('billTo'), name: buyer?.name || o.guestName || '—', lines: [buyerAddress || L(buyer?.area ?? '')].filter(Boolean) },
    detailsTitle: t('billOrderDetails'),
    details: [
      [t('billOrderNo'), o.no],
      [t('billPlaced'), `${day(placedAt)}, ${time(placedAt)}`],
      [t('billFor'), day(new Date(o.date + 'T00:00:00'))],
      [t('billSlot'), t(o.slot)],
      [t('billMode'), t(o.mode === 'pickup' ? 'modePickup' : 'modeDelivery')],
      [t('billStatus'), t(`st_${o.status}` as Key)],
    ],
    cols: { n: t('colNo'), item: t('colItem'), qty: t('colQty'), rate: t('colRate'), amount: t('colAmount') },
    items: o.items.map((i, k) => ({
      n: k + 1,
      name: L(i.name),
      unit: i.productId && state.products[i.productId]?.unit ? L(state.products[i.productId].unit!) : undefined,
      qty: i.qty,
      rate: money(i.price),
      amount: money(i.price * i.qty),
    })),
    totals: [
      [t('subtotal'), money(itemsSum)],
      ...(o.deliveryCharge > 0 ? [[t('deliveryFee'), money(o.deliveryCharge)] as [string, string]] : []),
      [t('total'), money(o.total)],
    ],
    words: lang === 'en' ? [t('billWords'), rupeesInWords(o.total)] : undefined,
    note: o.note ? [t('noteForMaker'), o.note] : undefined,
    payment: `${t('billPayment')}: ${o.paidAt ? t('billPaidOn', { date: day(new Date(o.paidAt)) }) : t('billPayDirectShort')}`,
    computer: t('billComputer'),
    legal: t('billNote'),
    thanks: t('billThanks'),
    thanksSub: t('billThanksSub', { name: firstName }),
    spread: t('billSpread'),
    link: t('billLink'),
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
      <View style={{ backgroundColor: colors.panel, borderRadius: 8, borderWidth: 1, borderColor: colors.line, padding: 18, gap: 16 }}>
        {/* Letterhead */}
        <Row style={{ alignItems: 'flex-start', paddingBottom: 14, borderBottomWidth: 3, borderBottomColor: colors.emerald }}>
          <Row gap={8} style={{ flex: 1, alignItems: 'center' }}>
            <LogoMark size={36} />
            <View>
              <Txt v="h2" color={colors.emerald} style={{ fontFamily: fonts.logo, letterSpacing: -0.5, lineHeight: 28 }}>aangan</Txt>
              <Txt v="label" color={colors.inkMuted}>aanganbazaar.in</Txt>
            </View>
          </Row>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Txt v="h3" color={colors.emerald} style={{ letterSpacing: 3, textTransform: 'uppercase' }}>{data.title}</Txt>
            <Txt v="small"><Txt v="small" color={colors.inkMuted}>{data.noLabel} </Txt>{data.no}</Txt>
            <Txt v="small"><Txt v="small" color={colors.inkMuted}>{data.dateLabel} </Txt>{data.date}</Txt>
          </View>
        </Row>

        {/* Seller and buyer */}
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 10 }}>
          {[data.seller, data.buyer].map((p) => (
            <View key={p.label} style={{ flex: wide ? 1 : undefined, borderWidth: 1, borderColor: colors.line, borderRadius: 6, padding: 12, gap: 2 }}>
              <Txt v="label" color={colors.saffronInk} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>{p.label}</Txt>
              <Txt v="bodyBold">{p.name}</Txt>
              {p.lines.map((l) => <Txt key={l} v="small" color={colors.inkMuted}>{l}</Txt>)}
            </View>
          ))}
        </View>

        {/* Order details */}
        <View style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 6, padding: 12, gap: 6 }}>
          <Txt v="label" color={colors.saffronInk} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>{data.detailsTitle}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 }}>
            {data.details.map(([l, v]) => (
              <Row key={l} gap={10} style={{ width: wide ? '47%' : '100%', justifyContent: 'space-between', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: colors.line }}>
                <Txt v="small" color={colors.inkMuted}>{l}</Txt>
                <Txt v="smallBold" style={{ textAlign: 'right', flexShrink: 1 }}>{v}</Txt>
              </Row>
            ))}
          </View>
        </View>

        {/* Items table */}
        <View style={{ borderRadius: 6, overflow: 'hidden', borderWidth: 1, borderColor: colors.line }}>
          <Row gap={0} style={{ backgroundColor: colors.emerald, paddingVertical: 8, paddingHorizontal: 10 }}>
            <Cell w={W.n} c head>{data.cols.n}</Cell>
            <Cell head min>{data.cols.item}</Cell>
            <Cell w={W.qty} c head>{data.cols.qty}</Cell>
            <Cell w={W.rate} r head>{data.cols.rate}</Cell>
            <Cell w={W.amt} r head>{data.cols.amount}</Cell>
          </Row>
          {data.items.map((i) => (
            <Row key={i.n} gap={0} style={{ paddingVertical: 9, paddingHorizontal: 10, alignItems: 'flex-start', backgroundColor: i.n % 2 ? colors.panel : colors.ivory, borderTopWidth: 1, borderTopColor: colors.line }}>
              <Cell w={W.n} c>{String(i.n)}</Cell>
              <View style={{ flex: 1, minWidth: 90, paddingRight: 6 }}>
                <Txt v="small">{i.name}</Txt>
                {!!i.unit && <Txt v="label" color={colors.inkMuted}>{i.unit}</Txt>}
              </View>
              <Cell w={W.qty} c>{String(i.qty)}</Cell>
              <Cell w={W.rate} r>{i.rate}</Cell>
              <Cell w={W.amt} r>{i.amount}</Cell>
            </Row>
          ))}
        </View>

        {/* Totals */}
        <View style={{ flexDirection: wide ? 'row' : 'column-reverse', gap: 14, alignItems: wide ? 'flex-start' : 'stretch' }}>
          <View style={{ flex: 1, gap: 2 }}>
            {data.words && <><Txt v="label" color={colors.inkMuted}>{data.words[0]}</Txt><Txt v="smallBold">{data.words[1]}</Txt></>}
          </View>
          <View style={{ width: wide ? 280 : '100%' }}>
            {data.totals.map(([l, v], k) => {
              const grand = k === data.totals.length - 1;
              return (
                <Row key={l} style={[{ paddingVertical: 6, paddingHorizontal: 10 }, grand && { borderTopWidth: 2, borderBottomWidth: 2, borderColor: colors.ink, backgroundColor: colors.ivory2, marginTop: 4 }]}>
                  <Txt v={grand ? 'bodyBold' : 'small'} style={{ flex: 1 }}>{l}</Txt>
                  <Txt v={grand ? 'h3' : 'small'}>{v}</Txt>
                </Row>
              );
            })}
          </View>
        </View>

        <View style={{ borderLeftWidth: 4, borderLeftColor: colors.saffron, backgroundColor: colors.ivory2, padding: 10 }}>
          <Txt v="small">{data.payment}</Txt>
        </View>
        {data.note && (
          <View style={{ gap: 2 }}>
            <Txt v="label" color={colors.saffronInk} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>{data.note[0]}</Txt>
            <Txt v="small">{data.note[1]}</Txt>
          </View>
        )}
        <View style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, gap: 2 }}>
          <Txt v="label" color={colors.inkMuted}>{data.computer}</Txt>
          <Txt v="label" color={colors.inkMuted}>{data.legal}</Txt>
        </View>
        <ThanksCard order={o} shop={shop} title={data.thanks} body={data.thanksSub} />
      </View>
    </Screen>
  );
}

function Cell({ children, w, c, r, head, min }: { children: string; w?: number; c?: boolean; r?: boolean; head?: boolean; min?: boolean }) {
  return (
    <Txt
      v={head ? 'label' : 'small'}
      color={head ? colors.ivory : colors.ink}
      style={[w ? { width: w } : { flex: 1, minWidth: min ? 90 : 0 }, { textAlign: c ? 'center' : r ? 'right' : 'left' }, head && { letterSpacing: 0.8, textTransform: 'uppercase' }]}
    >
      {children}
    </Txt>
  );
}
