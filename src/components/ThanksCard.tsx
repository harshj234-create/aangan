import { Linking, Platform, Share, View } from 'react-native';
import type { Order, Shop } from '@/data/types';
import { useT } from '@/i18n';
import { colors } from '@/theme';
import { CourtyardWatermark } from './CourtyardWatermark';
import { LogoMark } from './Icon';
import { Button, Txt } from './ui';

/** Thank-you and "tell a friend" card shown after every checkout and on the bill. */
export function ThanksCard({ order, shop, title, body }: { order: Order; shop: Shop; title: string; body: string }) {
  const { t, L } = useT();
  const share = () => {
    const msg = t('shareAanganMsg', { item: L(order.items[0]?.name ?? '').toLowerCase(), shop: L(shop.name) });
    if (Platform.OS === 'web' && !navigator.share) {
      void Linking.openURL('https://wa.me/?text=' + encodeURIComponent(msg));
      return;
    }
    void Share.share({ message: msg }).catch(() => {});
  };
  return (
    <View style={{ backgroundColor: colors.emerald, borderRadius: 20, overflow: 'hidden', padding: 22, gap: 10, alignItems: 'center' }}>
      <CourtyardWatermark variant="pattern" tone="onEmerald" />
      <LogoMark size={44} wall={colors.ivory} dot={colors.saffron} />
      <Txt v="h2" color={colors.ivory} style={{ textAlign: 'center' }}>{title}</Txt>
      <Txt v="body" color={colors.mistOnEmerald} style={{ textAlign: 'center', maxWidth: 460 }}>{body}</Txt>
      <Txt v="bodyBold" color={colors.saffronSoft} style={{ textAlign: 'center', maxWidth: 460 }}>{t('billSpread')}</Txt>
      <Button label={t('shareAangan')} icon="share" small onPress={share} style={{ marginTop: 4 }} />
    </View>
  );
}
