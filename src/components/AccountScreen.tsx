import { phoneText } from '@/lib/phone';
import Constants from 'expo-constants';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { allowDemoAuth, planPurchaseInApp } from '@/config/launch';
import { usePlanLine } from '@/components/PlanNotice';
import { isAdminUser, useMe, useStore } from '@/data/store';
import { useT } from '@/i18n';
import { colors } from '@/theme';
import { LanguagePicker } from './LanguagePicker';
import { useWide } from '@/lib/wide';
import { Avatar, Card, Divider, Grid, ListRow, Notice, Row, Screen, Toggle, Txt } from './ui';

/** Shared account tab for buyers and makers. */
export function AccountScreen() {
  const { state, actions } = useStore();
  const { me, myShop } = useMe();
  const planLine = usePlanLine(myShop);
  const { t } = useT();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const maker = state.session.mode === 'maker';
  const admin = isAdminUser(me);
  const wide = useWide();

  const switchMode = () => {
    if (maker) {
      actions.setMode('buyer');
      router.replace('/buy');
    } else {
      actions.setMode('maker');
      router.replace(myShop ? '/sell' : '/maker/setup');
    }
  };

  const exportData = async () => {
    const data = actions.exportMyData();
    if (!data) return setNote(t('exportFail'));
    await Clipboard.setStringAsync(JSON.stringify(data, null, 2));
    setNote(t('exportDone'));
  };

  const deleteAccount = async () => {
    setBusy(true);
    await actions.deleteMyAccount();
    setBusy(false);
    router.replace('/welcome');
  };

  return (
    <Screen title={t('account')} back={false} layout={wide ? 'full' : 'form'}>
      {wide ? (
        // Laptops: the account cards in two columns.
        <>
          {!!note && <Notice tone="green" icon="check" text={note} />}
          <Grid cols={2} gap={24}>
      <Card>
        <Row gap={14}>
          <Avatar name={me?.name || '?'} size={56} />
          <View style={{ flex: 1 }}>
            <Txt v="h2">{me?.name}</Txt>
            <Txt v="small" color={colors.inkMuted}>{phoneText(me?.phone)}{me?.area ? ' · ' + me.area : ''}</Txt>
            {!!me?.email && <Txt v="small" color={colors.inkMuted}>{me.email}</Txt>}
          </View>
        </Row>
        <ListRow icon="pen" label={t('editProfile')} onPress={() => router.push('/about-you')} />
      </Card>

      <Card>
        <Txt v="smallBold" color={colors.inkMuted}>{t('chooseLanguage')}</Txt>
        <LanguagePicker />
      </Card>

      <Card>
        <ListRow icon={maker ? 'bag' : 'store'} label={maker ? t('switchToBuyer') : myShop ? t('switchToMaker') : t('openMyShop')} onPress={switchMode} />
        {maker && myShop && (
          <>
            <Divider />
            <ListRow icon="store" label={t('tabShop')} sub={t('manageShopSub')} onPress={() => router.push('/sell/shop')} />
            <Divider />
            <ListRow icon="plus" label={t('addProduct')} sub={t('addProductSub')} onPress={() => router.push('/maker/product')} />
            <Divider />
            <ListRow icon="pen" label={t('shopSettings')} onPress={() => router.push('/maker/settings')} />
            <Divider />
            <ListRow icon="share" label={t('shareShop')} onPress={() => router.push('/maker/share')} />
            <Divider />
            <ListRow icon="user" label={t('tabCustomers')} onPress={() => router.push('/maker/customers')} />
            {!!planLine && (
              <>
                <Divider />
                <ListRow icon="star" label={t('subscribeTitle')} sub={planLine.text} onPress={planPurchaseInApp ? () => router.push('/subscribe') : undefined} />
              </>
            )}
          </>
        )}
        <Divider />
        <ListRow icon="chat" label={t('feedback')} onPress={() => router.push('/feedback')} />
        <Divider />
        <ListRow icon="bell" label={t('helpCall')} onPress={() => { actions.sendFeedback({ kind: 'app', text: '[Call back requested]' }); setNote(t('helpCallDone')); }} />
        {admin && (
          <>
            <Divider />
            <ListRow icon="admin" label={t('adminPanel')} sub={t('adminNote')} onPress={() => router.push('/admin')} />
          </>
        )}
      </Card>

      <Card>
        <ListRow icon="shield" label={t('privacyPolicy')} onPress={() => router.push('/legal/privacy')} />
        <Divider />
        <ListRow icon="pen" label={t('termsOfUse')} onPress={() => router.push('/legal/terms')} />
        <Divider />
        <ListRow icon="bag" label={t('exportMyData')} onPress={exportData} />
        <Divider />
        <ListRow icon="flag" label={t('deleteMyAccount')} onPress={busy ? undefined : deleteAccount} />
      </Card>

      <Card>
        <Toggle value={!!me?.marketingOptIn} onChange={(v) => actions.updateUser({ marketingOptIn: v })} label={t('marketingOptIn')} sub={t('marketingOptInSub')} />
      </Card>

      <Card>
        <ListRow icon="star" label={t('replayIntro')} onPress={actions.replayIntro} />
        {allowDemoAuth && (
          <>
            <Divider />
            <ListRow icon="refresh" label={t('resetDemo')} onPress={() => { actions.resetDemo(); setNote(t('resetDone')); router.replace('/welcome'); }} />
          </>
        )}
        {__DEV__ && (
          <>
            <Divider />
            <ListRow icon="grid" label={state.session.lang === 'hi' ? 'डिज़ाइन जाँच' : 'Design check'} sub="Dev" onPress={() => router.push('/design-check')} />
          </>
        )}
        <Divider />
        <ListRow icon="logout" label={t('signOut')} onPress={() => { actions.signOut(); router.replace('/welcome'); }} />
      </Card>
          </Grid>
        </>
      ) : (
        <>
      <Card>
        <Row gap={14}>
          <Avatar name={me?.name || '?'} size={56} />
          <View style={{ flex: 1 }}>
            <Txt v="h2">{me?.name}</Txt>
            <Txt v="small" color={colors.inkMuted}>{phoneText(me?.phone)}{me?.area ? ' · ' + me.area : ''}</Txt>
            {!!me?.email && <Txt v="small" color={colors.inkMuted}>{me.email}</Txt>}
          </View>
        </Row>
        <ListRow icon="pen" label={t('editProfile')} onPress={() => router.push('/about-you')} />
      </Card>

      <Card>
        <Txt v="smallBold" color={colors.inkMuted}>{t('chooseLanguage')}</Txt>
        <LanguagePicker />
      </Card>

      <Card>
        <ListRow icon={maker ? 'bag' : 'store'} label={maker ? t('switchToBuyer') : myShop ? t('switchToMaker') : t('openMyShop')} onPress={switchMode} />
        {maker && myShop && (
          <>
            <Divider />
            <ListRow icon="store" label={t('tabShop')} sub={t('manageShopSub')} onPress={() => router.push('/sell/shop')} />
            <Divider />
            <ListRow icon="plus" label={t('addProduct')} sub={t('addProductSub')} onPress={() => router.push('/maker/product')} />
            <Divider />
            <ListRow icon="pen" label={t('shopSettings')} onPress={() => router.push('/maker/settings')} />
            <Divider />
            <ListRow icon="share" label={t('shareShop')} onPress={() => router.push('/maker/share')} />
            <Divider />
            <ListRow icon="user" label={t('tabCustomers')} onPress={() => router.push('/maker/customers')} />
            {!!planLine && (
              <>
                <Divider />
                <ListRow icon="star" label={t('subscribeTitle')} sub={planLine.text} onPress={planPurchaseInApp ? () => router.push('/subscribe') : undefined} />
              </>
            )}
          </>
        )}
        <Divider />
        <ListRow icon="chat" label={t('feedback')} onPress={() => router.push('/feedback')} />
        <Divider />
        <ListRow icon="bell" label={t('helpCall')} onPress={() => { actions.sendFeedback({ kind: 'app', text: '[Call back requested]' }); setNote(t('helpCallDone')); }} />
        {admin && (
          <>
            <Divider />
            <ListRow icon="admin" label={t('adminPanel')} sub={t('adminNote')} onPress={() => router.push('/admin')} />
          </>
        )}
      </Card>
      {!!note && <Notice tone="green" icon="check" text={note} />}

      <Card>
        <ListRow icon="shield" label={t('privacyPolicy')} onPress={() => router.push('/legal/privacy')} />
        <Divider />
        <ListRow icon="pen" label={t('termsOfUse')} onPress={() => router.push('/legal/terms')} />
        <Divider />
        <ListRow icon="bag" label={t('exportMyData')} onPress={exportData} />
        <Divider />
        <ListRow icon="flag" label={t('deleteMyAccount')} onPress={busy ? undefined : deleteAccount} />
      </Card>

      <Card>
        <Toggle value={!!me?.marketingOptIn} onChange={(v) => actions.updateUser({ marketingOptIn: v })} label={t('marketingOptIn')} sub={t('marketingOptInSub')} />
      </Card>

      <Card>
        <ListRow icon="star" label={t('replayIntro')} onPress={actions.replayIntro} />
        {allowDemoAuth && (
          <>
            <Divider />
            <ListRow icon="refresh" label={t('resetDemo')} onPress={() => { actions.resetDemo(); setNote(t('resetDone')); router.replace('/welcome'); }} />
          </>
        )}
        {__DEV__ && (
          <>
            <Divider />
            <ListRow icon="grid" label={state.session.lang === 'hi' ? 'डिज़ाइन जाँच' : 'Design check'} sub="Dev" onPress={() => router.push('/design-check')} />
          </>
        )}
        <Divider />
        <ListRow icon="logout" label={t('signOut')} onPress={() => { actions.signOut(); router.replace('/welcome'); }} />
      </Card>
        </>
      )}
      <Txt v="small" color={colors.inkMuted} center>{t('version', { v: Constants.expoConfig?.version ?? '0.2.0' })}</Txt>
    </Screen>
  );
}
