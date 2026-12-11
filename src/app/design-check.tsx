import { Redirect } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { CourtyardWatermark } from '@/components/CourtyardWatermark';
import { AppHeader, nextLaunchArea } from '@/components/header';
import { Logo } from '@/components/Logo';
import { ShopCard, ShopRow } from '@/components/shop';
import {
  Badge,
  Button,
  Card,
  Chip,
  Divider,
  Empty,
  Field,
  Hero,
  ListRow,
  Notice,
  NumberedList,
  Row,
  Screen,
  SectionLabel,
  SectionTitle,
  Sheet,
  Stars,
  TextLink,
  Toast,
  Toggle,
  Txt,
} from '@/components/ui';
import { LAUNCH_AREAS } from '@/config/launch';
import { useLang, useStore } from '@/data/store';
import { colors, space } from '@/theme';

/**
 * Dev-only component gallery: every shared piece + both watermarks, EN + HI.
 * Open from Account → Design check when `__DEV__`, or `/design-check`.
 */
export default function DesignCheckScreen() {
  if (!__DEV__) return <Redirect href="/" />;
  return <DesignCheckBody />;
}

function DesignCheckBody() {
  const { lang, setLang } = useLang();
  const { state } = useStore();
  const hi = lang === 'hi';
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState(false);
  const [on, setOn] = useState(true);
  const [chip, setChip] = useState(true);
  const [cluster, setCluster] = useState<(typeof LAUNCH_AREAS)[number]>(LAUNCH_AREAS[0]);
  const sampleShop = Object.values(state.shops)[0];

  const copy = hi
    ? {
        title: 'डिज़ाइन जाँच',
        ivory: 'हाथीदांत पर',
        emerald: 'पन्ना पर',
        how: 'कैसे काम करता है',
        steps: ['पास के कारीगर खोजें', 'ऑर्डर भेजें', 'घर का बना पाएँ'],
        primary: 'आगे बढ़ें',
        secondary: 'और जानें',
        field: 'आपका नाम',
        empty: 'अभी कुछ नहीं है',
        notice: 'यह एक सूचना है',
        toast: 'सेव हो गया',
        sheet: 'नीचे की शीट',
        row: 'सेटिंग पंक्ति',
        toggle: 'छुट्टियाँ चालू',
        marks: 'वॉटरमार्क',
        pattern: 'दोहरा पैटर्न',
        single: 'एक बड़ा चिह्न',
        maker: 'कारीगर कार्ड',
        tabs: 'टैब बार',
        header: 'हेडर',
        display: 'डिस्प्ले',
        h1: 'शीर्षक एक',
        h2: 'शीर्षक दो',
        h3: 'शीर्षक तीन',
        body: 'बॉडी 17 — आँगन पढ़ने का आकार।',
        homemade: 'घर का बना, ',
        near: 'आपके पास।',
        small: 'छोटा म्यूटेड',
        seclabel: 'सेक्शन लेबल',
        subtle: 'inkSubtle सिर्फ़ लेबल',
        badgeNew: 'नया',
        badgeReply: 'जवाब',
        badgeDone: 'हो गया',
        badgePaid: 'पेड',
        badgeWait: 'रुको',
        badgeAlert: 'चेतावनी',
      }
    : {
        title: 'Design check',
        ivory: 'On ivory',
        emerald: 'On emerald',
        how: 'How it works',
        steps: ['Find makers near you', 'Place an order', 'Get home-made'],
        primary: 'Continue',
        secondary: 'Learn more',
        field: 'Your name',
        empty: 'Nothing here yet',
        notice: 'This is a notice',
        toast: 'Saved',
        sheet: 'Bottom sheet',
        row: 'Settings row',
        toggle: 'Holiday mode',
        marks: 'Watermarks',
        pattern: 'Repeating pattern',
        single: 'Single cropped mark',
        maker: 'Maker card',
        tabs: 'Tab bar',
        header: 'Header',
        display: 'Display',
        h1: 'Heading one',
        h2: 'Heading two',
        h3: 'Heading three',
        body: 'Body 17 — warm courtyard reading size.',
        homemade: 'Home-made, ',
        near: 'near you.',
        small: 'Small muted',
        seclabel: 'Section label',
        subtle: 'inkSubtle label only',
        badgeNew: 'New',
        badgeReply: 'Reply',
        badgeDone: 'Done',
        badgePaid: 'Paid',
        badgeWait: 'Wait',
        badgeAlert: 'Alert',
      };

  return (
    <Screen
      title={copy.title}
      right={
        <Row gap={8} style={{ paddingRight: 4 }}>
          <Chip label="EN" selected={!hi} onPress={() => setLang('en')} />
          <Chip label="हि" selected={hi} onPress={() => setLang('hi')} />
        </Row>
      }
    >
      <Notice
        text={
          hi
            ? 'कम गति: लॉन्च स्थिर लोगो; वॉटरमार्क स्थिर; टाइमलाइन पल्स बंद। फ़ॉन्ट स्केलिंग चालू। चौड़ाई 360 और 412: स्क्रीन पैड 22, टैब न्यूनतम 52।'
            : 'Reduce motion: intro is a still logo; watermarks stay static; timeline pulse off. Font scaling on. 360/412 width: screen pad 22, tab minHeight 52, header cluster + language pill wrap.'
        }
      />
      <SectionTitle title={copy.header} />
      <View style={{ marginHorizontal: -space.lg, backgroundColor: colors.ivory, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.line }}>
        <AppHeader
          cluster={hi ? cluster.hi : cluster.en}
          onClusterPress={() => setCluster(nextLaunchArea(cluster.en))}
        />
      </View>

      <SectionTitle title={copy.marks} />
      <Txt v="small" color={colors.inkMuted}>{copy.pattern} · {copy.single}</Txt>
      <View style={{ height: 140, backgroundColor: colors.ivory, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.line }}>
        <CourtyardWatermark variant="pattern" tone="onIvory" />
        <CourtyardWatermark variant="single" tone="onIvory" />
        <View style={{ padding: 16 }}><Txt v="h3">{copy.ivory}</Txt></View>
      </View>
      <View style={{ height: 160, backgroundColor: colors.emerald, borderRadius: 16, overflow: 'hidden' }}>
        <CourtyardWatermark variant="pattern" tone="onEmerald" />
        <CourtyardWatermark variant="single" tone="onEmerald" />
        <View style={{ padding: 16 }}><Txt v="h3" color={colors.ivory}>{copy.emerald}</Txt></View>
      </View>

      <SectionTitle title={copy.ivory} />
      <Logo size={56} tone="onIvory" />
      <SectionLabel label={copy.how} />
      <NumberedList items={copy.steps} />

      <Txt v="display">{copy.display}</Txt>
      <Txt v="h1">{copy.h1}</Txt>
      <Txt v="h2">{copy.h2}</Txt>
      <Txt v="h3">{copy.h3}</Txt>
      <Txt v="body">{copy.body}</Txt>
      <Txt v="body">
        {copy.homemade}<Txt v="body" italic color={colors.saffron}>{copy.near}</Txt>
      </Txt>
      <Txt v="small" color={colors.inkMuted}>{copy.small}</Txt>
      <Txt v="label" color={colors.saffronInk}>{copy.seclabel}</Txt>
      <Txt v="label" color={colors.inkSubtle}>{copy.subtle}</Txt>

      <Row gap={8} wrap>
        <Badge label={copy.badgeNew} tone="coral" />
        <Badge label={copy.badgeReply} tone="grey" />
        <Badge label={copy.badgeDone} tone="green" icon="check" />
        <Badge label={copy.badgePaid} tone="teal" />
        <Badge label={copy.badgeWait} tone="amber" />
        <Badge label={copy.badgeAlert} tone="red" />
      </Row>

      <Stars value={4} />
      <Chip label={hi ? 'चुना' : 'Selected'} selected={chip} onPress={() => setChip((v) => !v)} icon="check" />

      <Field label={copy.field} placeholder={hi ? 'नाम लिखें' : 'Type a name'} />
      <Field label={copy.field} error={hi ? 'ज़रूरी है' : 'Required'} value="" editable={false} />

      <Button label={copy.primary} onPress={() => { setToast(true); setTimeout(() => setToast(false), 1800); }} />
      <Button label={hi ? 'द्वितीयक' : 'Secondary'} kind="secondary" />
      <Button label={hi ? 'हल्का' : 'Ghost'} kind="ghost" />
      <Button label={hi ? 'खतरा' : 'Danger'} kind="danger" />
      <TextLink label={copy.secondary} onPress={() => setSheet(true)} />

      <Notice text={copy.notice} />
      <Notice tone="amber" icon="pause" text={copy.notice} />
      <Card>
        <ListRow icon="user" label={copy.row} sub={hi ? 'उप-पाठ' : 'Subtitle'} onPress={() => setSheet(true)} />
        <Divider />
        <Toggle value={on} onChange={setOn} label={copy.toggle} />
      </Card>
      <Empty text={copy.empty} icon="bag" action={<Button label={copy.primary} small onPress={() => {}} />} />

      {sampleShop && (
        <>
          <SectionTitle title={copy.maker} />
          <ShopRow shop={sampleShop} />
          <ShopCard shop={sampleShop} />
        </>
      )}

      <SectionTitle title={copy.tabs} />
      <View style={{ backgroundColor: colors.ivory, borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: 12, flexDirection: 'row' }}>
        {(hi ? ['घर', 'अनुरोध', 'ऑर्डर', 'खाता'] : ['Home', 'Requests', 'Orders', 'Account']).map((label, i) => (
          <View key={label} style={{ flex: 1, alignItems: 'center', minHeight: 52, justifyContent: 'center', gap: 4 }}>
            <Txt v="label" color={i === 0 ? colors.emerald : colors.inkMuted} style={{ fontSize: 11, letterSpacing: 0.4, textTransform: 'none' }}>{label}</Txt>
          </View>
        ))}
      </View>

      <View style={{ height: space.md }} />
      <SectionTitle title={copy.emerald} />
      <Hero style={{ padding: 22, gap: 16 }}>
        <Logo size={56} tone="onEmerald" />
        <SectionLabel label={copy.how} onEmerald />
        <Txt v="h1" color={colors.ivory}>
          {hi ? 'घर का बना, ' : 'Home-made, '}
          <Txt v="h1" color={colors.saffronSoft} italic={!hi}>{hi ? 'आपके पास।' : 'near you.'}</Txt>
        </Txt>
        <Txt v="body" color={colors.mistOnEmerald}>{hi ? 'पन्ना बैंड पर द्वितीयक पाठ।' : 'Secondary text on an emerald band.'}</Txt>
        <NumberedList items={copy.steps} onEmerald />
        <Button label={copy.primary} onPress={() => {}} />
        <TextLink label={copy.secondary} onEmerald onPress={() => setSheet(true)} />
      </Hero>

      <Sheet visible={sheet} onClose={() => setSheet(false)} title={copy.sheet}>
        <Txt v="body" color={colors.inkMuted}>{hi ? 'शीट सामग्री यहाँ।' : 'Sheet content goes here.'}</Txt>
        <Button label={hi ? 'बंद करें' : 'Close'} onPress={() => setSheet(false)} />
      </Sheet>
      <Toast text={copy.toast} visible={toast} />
    </Screen>
  );
}
