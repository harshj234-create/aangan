import { Screen, Txt } from '@/components/ui';
import { CONSENT_VERSION } from '@/data/store';
import { useT } from '@/i18n';
import { colors } from '@/theme';

/** Short in-app Privacy Policy (DPDP-oriented). Full legal text should be counsel-reviewed before launch. */
export default function PrivacyPolicy() {
  const { t } = useT();
  return (
    <Screen title={t('privacyPolicy')}>
      <Txt v="small" color={colors.inkMuted}>{t('policyVersion', { v: CONSENT_VERSION })}</Txt>
      <Txt v="body">{t('privacyP1')}</Txt>
      <Txt v="h3">{t('privacyCollectTitle')}</Txt>
      <Txt v="body">{t('privacyCollectBody')}</Txt>
      <Txt v="h3">{t('privacyUseTitle')}</Txt>
      <Txt v="body">{t('privacyUseBody')}</Txt>
      <Txt v="h3">{t('privacyShareTitle')}</Txt>
      <Txt v="body">{t('privacyShareBody')}</Txt>
      <Txt v="h3">{t('privacyRightsTitle')}</Txt>
      <Txt v="body">{t('privacyRightsBody')}</Txt>
      <Txt v="h3">{t('privacyKeepTitle')}</Txt>
      <Txt v="body">{t('privacyKeepBody')}</Txt>
      <Txt v="h3">{t('privacyAgeTitle')}</Txt>
      <Txt v="body">{t('privacyAgeBody')}</Txt>
      <Txt v="h3">{t('privacySecurityTitle')}</Txt>
      <Txt v="body">{t('privacySecurityBody')}</Txt>
      <Txt v="h3">{t('privacyGrievanceTitle')}</Txt>
      <Txt v="body">{t('privacyContact')}</Txt>
    </Screen>
  );
}
