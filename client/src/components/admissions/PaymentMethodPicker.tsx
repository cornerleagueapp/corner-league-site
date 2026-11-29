import type { AdmissionType } from "@/lib/admissions";
export type AdmissionPaymentMethod = "stripe" | "square" | "pay_at_event";
export function selectedAdmissionProvider(
  type: AdmissionType,
  value?: string,
): string {
  const methods =
    type.paymentMethods || (type.paidCheckoutReady ? ["stripe"] : []);
  if (value !== undefined)
    return methods.includes(value as AdmissionPaymentMethod) ? value : "";
  return methods.find((m) => m !== "pay_at_event") || "";
}
export function PaymentMethodPicker({
  type,
  value,
  onChange,
}: {
  type: AdmissionType;
  value?: string;
  onChange: (value: string) => void;
}) {
  if (type.priceCents === 0) return null;
  const selected = selectedAdmissionProvider(type, value);
  return (
    <div className="my-3 grid gap-2">
      <label className="grid gap-2 text-sm font-semibold">
        How would you like to pay?
        <select
          required
          aria-label={`Payment method for ${type.name}`}
          className="min-h-11 max-w-full rounded-lg border border-cl-border bg-cl-surface px-3 text-cl-ink"
          value={selected}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="" disabled>
            Choose a payment method
          </option>
          {(type.paymentMethods || ["stripe"]).map((p) => (
            <option key={p} value={p}>
              {p === "stripe"
                ? "Pay online with Stripe (recommended)"
                : p === "square"
                  ? "Pay online with Square"
                  : "Pay at the event · payment required before entry"}
            </option>
          ))}
        </select>
      </label>
      {selected === "pay_at_event" && (
        <p
          role="status"
          className="rounded-lg border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950"
        >
          This creates an unpaid reservation. You must pay the organizer at the
          event before an entry QR or Wallet pass is issued. Keep your
          reservation number and arrive before its expiry.
        </p>
      )}
    </div>
  );
}
