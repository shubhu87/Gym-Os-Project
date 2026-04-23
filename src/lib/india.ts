const INR = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(amount: number) {
  return INR.format(amount);
}

export function formatISTDate(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
}

export function isValidIndianPhone(phone: string) {
  const cleaned = phone.replace(/\s|-/g, "");
  return /^(\+91)?[6-9]\d{9}$/.test(cleaned);
}

export function isValidIndianPincode(pin: string) {
  return /^[1-9][0-9]{5}$/.test(pin.trim());
}

export function buildGstBreakdown(amount: number, gstRate = 18, interState = false) {
  const taxable = Math.round((amount * 100) / (100 + gstRate));
  const tax = amount - taxable;
  if (interState) {
    return { taxable, gstRate, igst: tax, cgst: 0, sgst: 0, total: amount };
  }
  return { taxable, gstRate, igst: 0, cgst: Math.round(tax / 2), sgst: Math.round(tax / 2), total: amount };
}
