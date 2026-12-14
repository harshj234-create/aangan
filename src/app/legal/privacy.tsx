import { Screen, SidePanel, Txt } from '@/components/ui';
import { useWide } from '@/lib/wide';
import { CONSENT_VERSION } from '@/data/store';
import { useT } from '@/i18n';
import { colors } from '@/theme';

/** Short in-app Privacy Policy (DPDP-oriented). Full legal text should be counsel-reviewed before launch. */
export default function PrivacyPolicy() {
  const { t } = useT();
  const wide = useWide();
  return (
    <Screen
      // Laptops: version and who to write to stay in view next to the text.
      aside={wide ? <SidePanel tone="soft"><Txt v="small" color={colors.inkMuted} style={{ fontSize: 13 }}>{t('policyVersion', { v: CONSENT_VERSION })}</Txt><Txt v="small" style={{ fontSize: 14, lineHeight: 21 }}>{t('privacyContact')}</Txt></SidePanel> : undefined}
      title={t('privacyPolicy')}>
      {!wide && <Txt v="small" color={colors.inkMuted}>{t('policyVersion', { v: CONSENT_VERSION })}</Txt>}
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
