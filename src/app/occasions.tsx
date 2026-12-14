import { router } from 'expo-router';
import { Card, Grid, Screen, Txt } from '@/components/ui';
import type { CategoryId } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { colors } from '@/theme';

const OCCASIONS: { key: Key; cat: CategoryId }[] = [
  { key: 'occBirthday', cat: 'cakes' },
  { key: 'occFestival', cat: 'sweets' },
  { key: 'occWedding', cat: 'mehndi' },
  { key: 'occBaby', cat: 'gifts' },
  { key: 'occGifting', cat: 'gifts' },
];

export default function OccasionsPage() {
  const { t } = useT();
  return (
    <Screen title={t('occasionsTitle')} layout="full">
      <Grid cols={3}>
      {OCCASIONS.map((o) => (
        <Card
          key={o.key}
          onPress={() => router.push({ pathname: '/buy', params: { cat: o.cat } })}
          accessibilityLabel={t(o.key)}
        >
          <Txt v="h3">{t(o.key)}</Txt>
          <Txt v="small" color={colors.inkMuted}>{t(`cat_${o.cat}` as Key)}</Txt>
        </Card>
      ))}
      </Grid>
    </Screen>
  );
}
