import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" },
  title: "Privacy Policy",
  description: "CardWiz Privacy Policy — your card data stays on your device. Never stores full card numbers or CVV.",
};

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy" updated="Last updated: 22 June 2026">
      <p>
        <b>TL;DR —</b> By default, all your wallet data stays <b>only on your device</b>. Google
        sign-in is optional (for Cloud Sync). We <b>never</b> collect full card numbers, CVVs, or
        banking credentials.
      </p>

      <h2>1. What we NEVER store</h2>
      <ul>
        <li>Full credit or debit card number</li>
        <li>CVV / security code</li>
        <li>Net-banking or bank login credentials</li>
        <li>OTP or payment authentication secrets</li>
      </ul>

      <h2>2. Stored locally on your device</h2>
      <p>Cards and settings you add are stored in browser local storage on your device only:</p>
      <ul>
        <li>Card name/type and optional nickname</li>
        <li>Optional last 4 digits (display identification only — never full numbers)</li>
        <li>Bill due date and reminder preferences</li>
        <li>Subscription status cache</li>
      </ul>

      <h2>3. Account &amp; Cloud Sync (optional)</h2>
      <p>
        Signing in with Google creates an account (email, name, Google ID, plan). Optional Cloud Sync
        syncs limited card metadata — card ID, nickname, last-4, due date — securely so your wallet
        follows you across browsers. Full card numbers, CVVs, and bank logins are <b>never</b>{" "}
        transmitted or stored.
      </p>

      <h2>4. On shopping checkout pages</h2>
      <p>
        On supported checkout pages, the extension reads order totals and visible bank offers in{" "}
        <b>read-only</b> mode solely to recommend the best card in your wallet. Nothing is auto-filled
        or leaked.
      </p>

      <h2>5. AI Chat (optional)</h2>
      <p>
        When you use <b>CardWiz AI</b> (cardwiz.in/ai), your prompt is processed by our backend and{" "}
        an AI provider (<b>Google Gemini</b>, or <b>Anthropic Claude</b> as a backup) to generate recommendations. When signed in, only the card{" "}
        <i>names</i> in your wallet may be passed as context — <b>never full card numbers, CVV, or payment details</b>.
        Please avoid typing sensitive credentials into chat. AI outputs may contain errors; verify
        terms with your card issuer before applying.
      </p>

      <h2>6. Affiliate links</h2>
      <p>
        Partner links and card apply buttons may include affiliate tracking tags. If you apply or shop
        through them, we may earn a small commission at <b>no extra cost to you</b>. We never share your
        personal details with affiliate networks.
      </p>

      <h2>7. Bank logos</h2>
      <p>
        To show bank icons beside cards, we load public issuer favicons via Google&apos;s favicon
        service (falling back to a monogram). Only the bank&apos;s public domain is requested — no
        user data is sent.
      </p>

      <h2>8. Data deletion</h2>
      <p>
        Uninstalling the extension immediately clears local storage. For cloud account/data deletion,{" "}
        <a href="mailto:gurpreetsj8871@gmail.com">email us</a>.
      </p>

      <h2>9. Contact</h2>
      <p>
        Questions? Email{" "}
        <a href="mailto:gurpreetsj8871@gmail.com">gurpreetsj8871@gmail.com</a>
      </p>
    </LegalPage>
  );
}
