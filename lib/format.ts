const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  return inrFormatter.format(Math.round(amount));
}

export function getDiscountPercent(price: number, originalPrice: number): number {
  if (originalPrice <= price || originalPrice <= 0) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export function formatDeliveryWindow(minDays: number, maxDays: number): string {
  if (minDays === maxDays) {
    return `${minDays} ${minDays === 1 ? "day" : "days"}`;
  }
  return `${minDays}-${maxDays} days`;
}

export function estimateDeliveryByPincode(pincode: string): {
  valid: boolean;
  message: string;
  daysLabel?: string;
} {
  const cleaned = pincode.trim();
  if (!/^[1-9][0-9]{5}$/.test(cleaned)) {
    return {
      valid: false,
      message: "Enter a valid 6-digit Indian pincode.",
    };
  }

  const firstDigit = Number(cleaned[0]);
  if (firstDigit <= 2) {
    return {
      valid: true,
      daysLabel: "2-3 business days",
      message: "Estimated delivery in 2-3 business days (Metro & North India).",
    };
  }
  if (firstDigit <= 5) {
    return {
      valid: true,
      daysLabel: "2-4 business days",
      message: "Estimated delivery in 2-4 business days (West & South India).",
    };
  }
  return {
    valid: true,
    daysLabel: "4-6 business days",
    message: "Estimated delivery in 4-6 business days (East & Rest of India).",
  };
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
