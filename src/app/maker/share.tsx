import * as Clipboard from 'expo-clipboard';
import { buzz } from '@/lib/haptics';
import { useState } from 'react';
import { Linking, Share, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Button, Card, Notice, Screen, Txt } from '@/components/ui';
import { SHOP_LINK_BASE, useMe } from '@/data/store';
import { useT } from '@/i18n';
import { useWide } from '@/lib/wide';
import { colors } from '@/theme';


export default function ShareShop() {
  const { myShop } = useMe();
  const { t, L } = useT();
  const [copied, setCopied] = useState(false);
  const wide = useWide();
  if (!myShop) return null;
  const link = SHOP_LINK_BASE + myShop.id.replace('shop_', '');
  const msg = t('shareMsg', { shop: L(myShop.name), link });

  const qr = (
      <Card style={{ alignItems: 'center' }}>
        <View style={{ padding: 12, backgroundColor: colors.ivory }}>
          <QRCode value={link} size={200} color={colors.ink} backgroundColor={colors.ivory} />
        </View>
        <Txt v="h3" center>{L(myShop.name)}</Txt>
        <Txt v="small" color={colors.inkMuted} center>{link}</Txt>
      </Card>
  );
  const whatsapp = <Button label={t('shareWhatsApp')} icon="share" onPress={() => Linking.openURL('https://wa.me/?text=' + encodeURIComponent(msg)).catch(() => Share.share({ message: msg }))} />;
  const copy = <Button label={copied ? t('copied') : t('copyLink')} kind="secondary" icon={copied ? 'check' : 'share'} onPress={async () => { await Clipboard.setStringAsync(link); setCopied(true); buzz('tap'); setTimeout(() => setCopied(false), 2000); }} />;

  if (wide) {
    // Laptops: the code to print on the left, the ways to send the link on the right.
    return (
      <Screen title={t('shareTitle')} layout="full">
        <View style={{ flexDirection: 'row', gap: 48, alignItems: 'flex-start' }}>
          <View style={{ width: 340 }}>{qr}</View>
          <View style={{ flex: 1, maxWidth: 560, gap: 18 }}>
            <Txt v="body" color={colors.inkMuted}>{t('shareSub')}</Txt>
            <Notice text={t('qrNote')} icon="qr" />
            <View style={{ flexDirection: 'row', gap: 12 }}>{whatsapp}{copy}</View>
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen title={t('shareTitle')}>
      <Txt v="body" color={colors.inkMuted}>{t('shareSub')}</Txt>
      {qr}
      <Notice text={t('qrNote')} icon="qr" />
      {whatsapp}
      {copy}
    </Screen>
  );
}
