import Script from "next/script";
import { Analytics as VercelAnalytics } from "@vercel/analytics/next";
import { money } from "@/lib/money";

/**
 * Vercel Web Analytics is cookieless and always on. GA4 loads only when
 * NEXT_PUBLIC_GA_ID is set; it is what ad platforms read conversions from.
 * The ChatGPT Ads pixel, once David has the snippet from ads.openai.com,
 * goes in the same place (see docs/growth-and-money.md).
 */
export function Analytics() {
  return (
    <>
      <VercelAnalytics />
      {money.gaId && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${money.gaId}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${money.gaId}');`}
          </Script>
        </>
      )}
      {money.adsenseClient && (
        <Script async strategy="afterInteractive" crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${money.adsenseClient}`} />
      )}
    </>
  );
}
