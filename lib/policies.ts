import type { PolicyKey } from "./api";
import type { SiteSettings } from "./types";

/** The time the shop allows for reporting a damaged or wrong item. */
const reportTime = (s: SiteSettings) => s.damageWindow?.trim() || "24-48 hours";
/** "3-4 working days", taken from the delivery line in the admin settings. */
const deliveryTime = (s: SiteSettings) => s.deliveryNote?.match(/\d+(?:\s*(?:-|to)\s*\d+)?\s*(?:working |business )?days?/i)?.[0];
/** The shop's own lines as sentences, skipping the ones not filled in. */
const sentences = (...lines: (string | undefined)[]) => lines.map((l) => l?.trim().replace(/\.$/, "")).filter(Boolean).map((l) => `${l}.`).join(" ");

/** The rule in one line, for product pages and the checkout. Customers have to see it before they pay. */
export const FINAL_SALE = "Orders can't be cancelled, returned or refunded. Only items damaged in shipping or delivered by mistake are exchanged.";

/** The policy pages: address, title and the text used until the store has its own. */
export const POLICIES: { slug: string; key: PolicyKey; title: string; description: string; text: (s: SiteSettings) => [string, string][] }[] = [
  {
    slug: "shipping",
    key: "shipping",
    title: "Shipping & delivery",
    description: "Where Mirasha delivers in India, how long it takes, what delivery and cash on delivery cost, and how to track your order.",
    text: (s) => [
      ["Where we deliver", "We offer Pan-India delivery, bringing Mirasha's wellness essentials straight to your doorstep across India."],
      ["Shipping and delivery charges", "Applicable shipping charges, if any, will be displayed at checkout before you complete your purchase."],
      ["Cash on Delivery (COD)", "Cash on Delivery is available on eligible orders. A COD handling charge will apply to orders above ₹500. Any applicable charges will be displayed at checkout."],
      ["Estimated delivery time", `${sentences(s.dispatchNote)} ${deliveryTime(s) ? `We aim to deliver your orders within ${deliveryTime(s)}, depending on your delivery PIN code and location.` : "The delivery time depends on your delivery PIN code and location."}`.trim()],
      ["Tracking your order", "Once your order has been dispatched, tracking details will be shared with you so you can stay updated on your shipment."],
      ["Need assistance?", "For any questions regarding your order or delivery, feel free to reach out to our customer support team. We're happy to assist you."],
    ],
  },
  {
    slug: "returns",
    key: "refund",
    title: "Returns & exchanges",
    description: "Mirasha doesn't offer returns or refunds. How to get an exchange when a product arrives damaged or isn't the one you ordered.",
    text: (s) => [
      ["Returns", "At Mirasha, we currently do not offer returns or refunds on purchases. Exchanges are only applicable in cases where an incorrect product has been delivered or the product has been damaged during shipping."],
      ["Damaged or incorrect items", `If you receive a damaged product or an item different from what you ordered, please notify our customer support team within ${reportTime(s)} of delivery.\n\nTo process your exchange request, you must provide:\n- A clear video of the complete package opening process.\n- Images of the outer packaging and the product received.\n- Your order number and relevant details.\n\nPlease ensure that the packaging is clearly visible in the opening video. Exchange requests will be reviewed once the required proof has been received and verified by our team.`],
      ["How to request an exchange", "For exchange-related queries, please contact us through our official customer support WhatsApp number or email address.\n\nOur support team will review your request and guide you through the next steps."],
      ["Refunds", "Mirasha does not offer refunds or accept return requests. Exchanges are only considered for verified cases involving damaged or incorrectly delivered products."],
      ["Cancelling or updating an order", "Once an order has been placed, cancellations are not accepted.\n\nHowever, if you need to update any order details, such as your delivery address or contact information, please reach out to our customer support team as soon as possible. We will try to accommodate the requested changes from our end, subject to the order's processing and dispatch status."],
    ],
  },
  {
    slug: "privacy",
    key: "privacy",
    title: "Privacy policy",
    description: "What Mirasha knows about you, why, and how to have it changed or deleted.",
    text: (s) => [
      ["What we collect", "Your name, email, mobile number and addresses, the orders you place, and messages you send us. Your payment details are handled by our payment partners; we never see or store your card number."],
      ["Why we use it", "To deliver your orders, keep you signed in, answer your questions and, if you subscribed, tell you about offers."],
      ["Our chat assistant", "Mira, the assistant on this website and on WhatsApp, is automated. Questions you ask it, and the order or account details needed to answer them, are processed by our AI provider. We keep the questions to improve our answers, and our WhatsApp chats so the team can help you, so please don't write passwords, card numbers or codes there."],
      ["Who we share it with", "Only the services that need it to run the shop, such as payment, delivery, messaging and hosting providers. We don't sell your data."],
      ["Your choices", `You can change your details under My account at any time. To get a copy of your data or have your account deleted, write to ${s.supportEmail || "us"}.`],
      ["How we count visits", `We count how often pages are opened, which website people come from and what they search for here. These are daily totals, not linked to you. ${s.googleAnalyticsId ? "We also use Google Analytics, which sets its own cookies to recognise a returning browser. We have switched off its advertising features, and it stays off when your browser sends a Global Privacy Control signal." : "We don't use advertising or tracking cookies for this."}`],
    ],
  },
  {
    slug: "terms",
    key: "terms",
    title: "Terms of use",
    description: "The terms that apply when you use the Mirasha website and order from it.",
    text: () => [
      ["Ordering", "An order is accepted once it is paid for, or confirmed for cash on delivery. If we can't fulfil an order, for example because a product is out of stock, we'll cancel it and refund you in full. Once it is placed, you can't cancel or return it. See Returns & exchanges for damaged or wrong items."],
      ["Prices", "Prices are in Indian rupees and include GST. Only one coupon can be used per order, and offers can end at any time."],
      ["Health information", "The information on this website is not medical advice, and our products are not intended to diagnose, treat, cure or prevent any disease. Please ask a doctor before use if you are pregnant, breastfeeding, taking medicine or have a medical condition."],
      ["Your account", "Keep your password and codes to yourself, and tell us if you think someone else has used your account."],
      ["Governing law", "These terms are governed by the laws of India."],
    ],
  },
];
