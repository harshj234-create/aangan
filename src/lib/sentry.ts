import * as Sentry from '@sentry/react-native';

// Crash reports. Off until EXPO_PUBLIC_SENTRY_DSN is set (Sentry → Project settings → Client keys).
// Privacy: no IP or user details, no screen recordings, no performance tracing; phone numbers,
// UPI ids and emails are blanked out of every report before it leaves the phone.
const DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;
export const sentryOn = !!DSN && !__DEV__;

const PRIVATE = [/\+?\d[\d\s-]{8,}\d/g, /[\w.-]+@[\w.-]+/g];
const scrub = (s?: string) => (s ? PRIVATE.reduce((t, r) => t.replace(r, '•••'), s) : s);

if (sentryOn) {
  Sentry.init({
    dsn: DSN,
    sendDefaultPii: false,
    tracesSampleRate: 0,
    enableAutoSessionTracking: true,
    beforeSend(event) {
      delete event.user;
      if (event.request) { delete event.request.cookies; delete event.request.headers; event.request.url = scrub(event.request.url?.split('?')[0]); }
      event.message = scrub(event.message);
      for (const ex of event.exception?.values ?? []) ex.value = scrub(ex.value);
      return event;
    },
    beforeBreadcrumb(b) {
      if (b.category === 'console' || b.category === 'ui.input') return null;
      b.message = scrub(b.message);
      if (b.data?.url) b.data.url = String(b.data.url).split('?')[0];
      return b;
    },
  });
}

/** Wraps the root layout so crashes in any screen are reported (a no-op when Sentry is off). */
export const withSentry = <T,>(c: T): T => (sentryOn ? (Sentry.wrap(c as never) as T) : c);
