import { Screen, SidePanel, Txt } from '@/components/ui';
import { useWide } from '@/lib/wide';
import { CONSENT_VERSION } from '@/data/store';
import { useT } from '@/i18n';
import { colors } from '@/theme';

/** Short in-app Terms. Counsel must review before public launch. */
export default function TermsOfUse() {
  const { t } = useT();
  const wide = useWide();
  return (
    <Screen
      // Laptops: version and who to write to stay in view next to the text.
      aside={wide ? <SidePanel tone="soft"><Txt v="small" color={colors.inkMuted} style={{ fontSize: 13 }}>{t('policyVersion', { v: CONSENT_VERSION })}</Txt><Txt v="small" style={{ fontSize: 14, lineHeight: 21 }}>{t('termsContact')}</Txt></SidePanel> : undefined}
      title={t('termsOfUse')}>
      {!wide && <Txt v="small" color={colors.inkMuted}>{t('policyVersion', { v: CONSENT_VERSION })}</Txt>}
      <Txt v="body">{t('termsP1')}</Txt>
      <Txt v="h3">{t('termsMakersTitle')}</Txt>
      <Txt v="body">{t('termsMakersBody')}</Txt>
      <Txt v="h3">{t('termsFeesTitle')}</Txt>
      <Txt v="body">{t('termsFeesBody')}</Txt>
      <Txt v="body">{t('termsFeesOld')}</Txt>
      <Txt v="h3">{t('termsPayTitle')}</Txt>
      <Txt v="body">{t('termsPayBody')}</Txt>
      <Txt v="h3">{t('termsCancelTitle')}</Txt>
      <Txt v="body">{t('termsCancelBody')}</Txt>
      <Txt v="h3">{t('termsBharosaTitle')}</Txt>
      <Txt v="body">{t('termsBharosaBody')}</Txt>
      <Txt v="h3">{t('termsDeliveryTitle')}</Txt>
      <Txt v="body">{t('termsDeliveryBody')}</Txt>
      <Txt v="h3">{t('termsContentTitle')}</Txt>
      <Txt v="body">{t('termsContentBody')}</Txt>
      <Txt v="h3">{t('termsConductTitle')}</Txt>
      <Txt v="body">{t('termsConductBody')}</Txt>
      <Txt v="h3">{t('termsLimitsTitle')}</Txt>
      <Txt v="body">{t('termsLimitsBody')}</Txt>
      <Txt v="body" color={colors.inkMuted}>{t('termsContact')}</Txt>
    </Screen>
  );
}
