/** An order as the account page gets it from the API. */
export interface CustomerOrder {
  _id: string;
  orderNumber: string;
  /** the number shown on the payment page and in its emails */
  paymentReference: string | null;
  status: string;
  createdAt: string;
  items: { slug: string; sku: string; name: string; label: string; unitPrice: number; quantity: number; lineTotal: number; image: string | null; available: boolean }[];
  subtotal: number;
  discount: number;
  coupon: { code: string } | null;
  shipping: number;
  total: number;
  customer: { name: string; email?: string; phone?: string };
  shippingAddress?: { line1?: string; line2?: string; city?: string; state?: string; pincode?: string };
  payment: { method: string | null; status: string };
  shipments: { company: string; number: string; url: string | null; status: string | null }[];
  timeline: { status: string; at: string }[];
  requests: { id: string; type: "cancel" | "return" | "help"; reason: string; message: string; status: string; reply: string; at: string }[];
  /** return = report a damaged, faulty or wrong item */
  can: { return: boolean };
}

/** The way of an order, as its progress bar shows it. */
export const STEPS = [
  { id: "paid", label: "Order placed" },
  { id: "processing", label: "Being packed" },
  { id: "shipped", label: "Shipped" },
  { id: "delivered", label: "Delivered" },
];

export const STATUS_LABEL: Record<string, string> = {
  pending_payment: "Awaiting payment",
  paid: "Paid",
  processing: "Being packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const REQUEST_LABEL: Record<string, string> = { cancel: "Cancellation", return: "Damaged or wrong item", help: "Help" };
export const REQUEST_STATUS: Record<string, string> = { open: "Waiting for our reply", accepted: "Accepted", declined: "Declined", done: "Completed" };

export const orderDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
