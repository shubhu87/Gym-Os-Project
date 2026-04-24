import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CreditCard, QrCode, Smartphone, Link2, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { formatINR } from "@/lib/india";

type Method = "card" | "upi" | "qr" | "link";

const methods: {
  id: Method;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  hint: string;
}[] = [
  { id: "card", label: "Card", icon: CreditCard, hint: "Visa, Mastercard, Amex" },
  { id: "upi", label: "UPI", icon: Smartphone, hint: "Pay via UPI ID" },
  { id: "qr", label: "QR", icon: QrCode, hint: "Scan with any wallet" },
  { id: "link", label: "Pay link", icon: Link2, hint: "Email a hosted link" },
];

export function PaymentDialog({
  open,
  onOpenChange,
  amount,
  reference,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  amount: number;
  reference: string;
  onSuccess?: () => void;
}) {
  const [method, setMethod] = React.useState<Method>("card");
  const [submitting, setSubmitting] = React.useState(false);

  function handlePay() {
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      onSuccess?.();
      onOpenChange(false);
      toast.success(`Payment of ${formatINR(amount)} initiated`, {
        description: `${reference} via ${methods.find((m) => m.id === method)?.label}`,
      });
    }, 700);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Complete payment</DialogTitle>
          <DialogDescription>
            {formatINR(amount)} - {reference}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2">
          {methods.map((methodOption) => {
            const Icon = methodOption.icon;
            const active = method === methodOption.id;
            return (
              <button
                key={methodOption.id}
                type="button"
                onClick={() => setMethod(methodOption.id)}
                className={cn(
                  "relative flex items-start gap-3 p-3 rounded-lg border text-left transition-all",
                  active
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border bg-card hover:border-foreground/30",
                )}
              >
                <div
                  className={cn(
                    "h-9 w-9 rounded-md grid place-items-center shrink-0",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium leading-tight">{methodOption.label}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{methodOption.hint}</div>
                </div>
                {active && <Check className="absolute top-2 right-2 h-3.5 w-3.5 text-primary" />}
              </button>
            );
          })}
        </div>

        <div className="space-y-3 pt-2">
          {method === "card" && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="card-num" className="text-xs">
                  Card number
                </Label>
                <Input id="card-num" placeholder="4242 4242 4242 4242" className="font-mono" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="exp" className="text-xs">
                    Expiry
                  </Label>
                  <Input id="exp" placeholder="MM / YY" className="font-mono" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cvc" className="text-xs">
                    CVC
                  </Label>
                  <Input id="cvc" placeholder="123" className="font-mono" />
                </div>
              </div>
            </>
          )}
          {method === "upi" && (
            <div className="space-y-1.5">
              <Label htmlFor="upi-id" className="text-xs">
                UPI ID
              </Label>
              <Input id="upi-id" placeholder="name@bank" />
            </div>
          )}
          {method === "qr" && (
            <div className="rounded-lg border border-border bg-secondary/40 p-6 grid place-items-center">
              <div className="h-40 w-40 rounded-md bg-white border border-border grid place-items-center">
                <div
                  className="h-32 w-32"
                  style={{
                    backgroundImage: "repeating-conic-gradient(#000 0% 25%, #fff 0% 50%)",
                    backgroundSize: "16px 16px",
                  }}
                />
              </div>
              <div className="text-xs text-muted-foreground mt-3">
                Scan to pay {formatINR(amount)}
              </div>
            </div>
          )}
          {method === "link" && (
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs">
                Send link to email
              </Label>
              <Input id="email" type="email" placeholder="member@email.com" />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handlePay} disabled={submitting}>
            {submitting ? "Processing..." : `Pay ${formatINR(amount)}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
