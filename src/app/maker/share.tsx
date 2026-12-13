import * as Clipboard from 'expo-clipboard';
import { buzz } from '@/lib/haptics';
import { useState } from 'react';
import { Linking, Share, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Button, Card, Notice, Screen, Txt } from '@/components/ui';
import { SHOP_LINK_BASE, useMe } from '@/data/store';
import { useT } from '@/i18n';
import { colors } from '@/theme';


export default function ShareShop() {
  const { myShop } = useMe();
  const { t, L } = useT();
  const [copied, setCopied] = useState(false);
  if (!myShop) return null;
  const link = SHOP_LINK_BASE + myShop.id.replace('shop_', '');
  const msg = t('shareMsg', { shop: L(myShop.name), link });

  return (
    <Screen title={t('shareTitle')}>
      <Txt v="body" color={colors.inkMuted}>{t('shareSub')}</Txt>
      <Card style={{ alignItems: 'center' }}>
        <View style={{ padding: 12, backgroundColor: colors.ivory }}>
          <QRCode value={link} size={200} color={colors.ink} backgroundColor={colors.ivory} />
        </View>
        <Txt v="h3" center>{L(myShop.name)}</Txt>
        <Txt v="small" color={colors.inkMuted} center>{link}</Txt>
      </Card>
      <Notice text={t('qrNote')} icon="qr" />
      <Button label={t('shareWhatsApp')} icon="share" onPress={() => Linking.openURL('https://wa.me/?text=' + encodeURIComponent(msg)).catch(() => Share.share({ message: msg }))} />
      <Button label={copied ? t('copied') : t('copyLink')} kind="secondary" icon={copied ? 'check' : 'share'} onPress={async () => { await Clipboard.setStringAsync(link); setCopied(true); buzz('tap'); setTimeout(() => setCopied(false), 2000); }} />
    </Screen>
  );
}
