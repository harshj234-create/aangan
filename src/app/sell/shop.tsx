import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { RatingLine } from '@/components/shop';
import { Avatar, Badge, Button, Card, Divider, Empty, Grid, ListRow, Row, Screen, SectionTitle, Thumb, Txt } from '@/components/ui';
import { useMe, useStore } from '@/data/store';
import { useT, type Key } from '@/i18n';
import { useWide } from '@/lib/wide';
import { colors } from '@/theme';

export default function MyShop() {
  const { state, actions } = useStore();
  const { myShop } = useMe();
  const { t, L, money } = useT();
  const wide = useWide();
  if (!myShop) return null;
  const products = Object.values(state.products).filter((p) => p.shopId === myShop.id).sort((a, b) => a.createdAt - b.createdAt);
  const levelTone = myShop.level === 'verified' ? 'green' : myShop.level === 'pending' ? 'amber' : 'grey';

  const profile = (
      <Card>
        <Row gap={14}>
          <Avatar name={L(myShop.name)} photo={myShop.photo} tint={myShop.tint} size={60} />
          <View style={{ flex: 1, gap: 4 }}>
            <Txt v="h2" numberOfLines={1}>{L(myShop.name)}</Txt>
            <Row gap={6} wrap>
              <Badge label={myShop.trusted ? t('trustedMaker') : t(`level_${myShop.level}` as Key)} tone={levelTone} icon={myShop.level === 'verified' ? 'shield' : undefined} />
              {myShop.holiday && <Badge label={t('onHoliday')} tone="amber" />}
            </Row>
            <RatingLine shopId={myShop.id} />
          </View>
        </Row>
        <Txt v="small" color={colors.inkMuted}>{t('followers', { n: myShop.followerCount ?? myShop.followers.length })}</Txt>
        <Button label={t('viewAsBuyer')} kind="secondary" small icon="search" onPress={() => router.push(`/shop/${myShop.id}`)} />
      </Card>
  );
  const links = (
      <Card>
        <ListRow icon="plus" label={t('addProduct')} sub={t('addProductSub')} onPress={() => router.push('/maker/product')} />
        <Divider />
        <ListRow icon="shield" label={t('verification')} sub={t(`level_${myShop.level}` as Key)} onPress={() => router.push('/maker/verify')} />
        <Divider />
        <ListRow icon="store" label={t('shopSettings')} onPress={() => router.push('/maker/settings')} />
        <Divider />
        <ListRow icon="qr" label={t('shareShop')} onPress={() => router.push('/maker/share')} />
        <Divider />
        <ListRow icon="user" label={t('tabCustomers')} onPress={() => router.push('/maker/customers')} />
      </Card>
  );

  return (
    // Laptops: the shop card and its settings on the right, products as a grid on the left.
    <Screen title={t('tabShop')} back={false} aside={wide ? <>{profile}{links}</> : undefined}>
      {!wide && profile}
      {!wide && links}

      <SectionTitle title={t('products')} right={<Button label={t('add')} small icon="plus" onPress={() => router.push('/maker/product')} />} />
      {!products.length && <Empty icon="camera" text={t('noProducts')} action={<Button label={t('addProduct')} icon="plus" onPress={() => router.push('/maker/product')} />} />}
      <Grid cols={2}>
      {products.map((p) => (
        <Card key={p.id} onPress={() => router.push({ pathname: '/maker/product', params: { id: p.id } })} accessibilityLabel={L(p.name)}>
          <Row gap={14}>
            <Thumb photo={p.photo} tint={p.tint} size={64} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt v="h3" numberOfLines={1}>{L(p.name)}</Txt>
              <Txt v="small" color={colors.inkMuted}>{money(p.price)}{p.unit ? ' · ' + L(p.unit) : ''}</Txt>
            </View>
            <Pressable accessibilityRole="switch" accessibilityState={{ checked: p.available }} onPress={() => actions.toggleProduct(p.id)} hitSlop={8}>
              <Badge label={p.available ? t('available') : t('paused')} tone={p.available ? 'green' : 'grey'} />
            </Pressable>
          </Row>
        </Card>
      ))}
      </Grid>
    </Screen>
  );
}
