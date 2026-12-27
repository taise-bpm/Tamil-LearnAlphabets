declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA_MEASUREMENT_ID = 'G-FMTCQV2TMH';

export function trackModeView(mode: string) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;

  window.gtag('event', 'page_view', {
    page_title: `Tamil Alphabet Tutor - ${mode}`,
    page_path: `/${mode}`,
    send_to: GA_MEASUREMENT_ID
  });
}
