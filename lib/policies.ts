import type { PolicyKey } from "./api";
import type { SiteSettings } from "./types";

/** " within 7 days of delivery", or nothing while the shop hasn't set that time in the admin settings. */
const within = (time?: string, after = "") => (time?.trim() ? ` within ${time.trim()}${after}` : "");
/** The shop's own lines as sentences, skipping the ones not filled in. */
const sentences = (...lines: (string | undefined)[]) => lines.map((l) => l?.trim().replace(/\.$/, "")).filter(Boolean).map((l) => `${l}.`).join(" ");

/** The policy pages: address, title and the text used until the store has its own. */
export const POLICIES: { slug: string; key: PolicyKey; title: string; description: string; text: (s: SiteSettings) => [string, string][] }[] = [
  {
    slug: "shipping",
    key: "shipping",
    title: "Shipping & delivery",
    description: "How and when Mirasha delivers across India, and what delivery costs.",
    text: (s) => [
      ["Where we deliver", "We deliver across India."],
      ["Delivery charges", `Delivery is free on orders of ₹${s.freeShippingAbove ?? 499} or more. Below that, a delivery fee of ₹${s.shippingFee ?? 49} applies. The final charge is always shown before you pay.`],
      ["How long it takes", `${sentences(s.dispatchNote, s.deliveryNote)} The time depends on your PIN code. If you need an order by a certain date, please ask us first.`.trim()],
      ["Tracking your order", "Once your parcel is on its way, you'll find its tracking details under My account, in the order."],
    ],
  },
  {
    slug: "returns",
    key: "refund",
    title: "Returns & refunds",
    description: "How to return a Mirasha product or report a damaged parcel, and when refunds arrive.",
    text: (s) => [
      ["Returns", `Unopened products can be returned${within(s.returnWindow, " of delivery")}. For hygiene and safety, opened products can't be returned unless they arrived damaged or faulty.`],
      ["Damaged or wrong items", `If something arrives damaged, or isn't what you ordered, tell us${within(s.damageWindow, " of delivery") || " as soon as you can"} with a photo and we'll replace it.`],
      ["How to ask for a return", "Open the order under My account and choose Return or replace. You can also message us on WhatsApp with your order number."],
      ["Refunds", `Refunds go back to the original payment method${within(s.refundTime)} after we receive the product. For cash on delivery orders, we'll ask you for a UPI ID or bank account.`],
      ["Cancelling an order", "You can ask to cancel an order from My account until it has been shipped."],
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
    ],
  },
  {
    slug: "terms",
    key: "terms",
    title: "Terms of use",
    description: "The terms that apply when you use the Mirasha website and order from it.",
    text: () => [
      ["Ordering", "An order is accepted once it is paid for, or confirmed for cash on delivery. If we can't fulfil an order, for example because a product is out of stock, we'll cancel it and refund you in full."],
      ["Prices", "Prices are in Indian rupees and include GST. Only one coupon can be used per order, and offers can end at any time."],
      ["Health information", "The information on this website is not medical advice, and our products are not intended to diagnose, treat, cure or prevent any disease. Please ask a doctor before use if you are pregnant, breastfeeding, taking medicine or have a medical condition."],
      ["Your account", "Keep your password and codes to yourself, and tell us if you think someone else has used your account."],
      ["Governing law", "These terms are governed by the laws of India."],
    ],
  },
];
