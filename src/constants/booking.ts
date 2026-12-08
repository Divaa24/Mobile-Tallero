export type PaymentMethodCode = "CASH" | "TRANSFER" | "QRIS";

export const PAYMENT_METHODS: { id: PaymentMethodCode; label: string }[] = [
  { id: "CASH", label: "Bayar di Bengkel" },
  { id: "TRANSFER", label: "Transfer Bank" },
  { id: "QRIS", label: "QRIS / E-Wallet" },
];

export const TIME_SLOTS = ["09:00", "10:00", "13:30", "15:30"];

export const getPaymentMethodLabel = (method?: string | null): string => {
  const found = PAYMENT_METHODS.find((m) => m.id === method);
  return found ? found.label : "Bayar di Bengkel";
};

export const isOnlinePayment = (method?: string | null): boolean =>
  method === "QRIS" || method === "TRANSFER";

export const buildBookingDateIso = (timeStr: string): string => {
  const [hoursStr, minutesStr] = timeStr.split(":");
  const date = new Date();
  const hours = parseInt(hoursStr, 10);
  const minutes = parseInt(minutesStr, 10);
  if (!Number.isNaN(hours) && !Number.isNaN(minutes)) {
    date.setHours(hours, minutes, 0, 0);
  }
  return date.toISOString();
};
