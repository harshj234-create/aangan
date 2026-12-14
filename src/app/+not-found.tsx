import { NotFound, Screen } from '@/components/ui';
import { useT } from '@/i18n';

/** Any link that doesn't match a page: the same calm "not here" message the app uses elsewhere. */
export default function NotFoundPage() {
  const { t } = useT();
  return (
    <Screen title={t('notFoundPage')} layout="full">
      <NotFound />
    </Screen>
  );
}
