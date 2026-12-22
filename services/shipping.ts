export interface ServiceabilityResult {
  serviceable: boolean;
  pincode: string;
  codAvailable: boolean;
  estimatedChargePaise: number;
  note: string;
}

export interface ShipmentCreateInput {
  orderId: string;
  orderNumber: string;
  pincode: string;
  weightGrams?: number;
}

export interface ShipmentCreateResult {
  provider: "MANUAL" | "SHIPROCKET";
  trackingNumber: string | null;
  carrier: string | null;
}

/**
 * Provider interface designed so Shiprocket (or another Indian logistics partner)
 * can be plugged in later without changing order workflows.
 */
export interface ShippingProvider {
  checkServiceability(pincode: string, subtotalPaise: number): Promise<ServiceabilityResult>;
  createShipment(input: ShipmentCreateInput): Promise<ShipmentCreateResult>;
}

const INDIAN_PIN_REGEX = /^[1-9][0-9]{5}$/;

export function isValidIndianPincode(pincode: string): boolean {
  return INDIAN_PIN_REGEX.test(pincode.trim());
}

export const defaultShippingProvider: ShippingProvider = {
  async checkServiceability(pincode: string, subtotalPaise: number) {
    const clean = pincode.trim();
    if (!isValidIndianPincode(clean)) {
      return {
        serviceable: false,
        pincode: clean,
        codAvailable: false,
        estimatedChargePaise: 0,
        note: "Enter a valid 6-digit Indian PIN code.",
      };
    }

    const chargePaise = subtotalPaise >= 149_900 ? 0 : 9_900;
    return {
      serviceable: true,
      pincode: clean,
      codAvailable: true,
      estimatedChargePaise: chargePaise,
      note: "Cash on Delivery available. Exact delivery timeline will be confirmed on dispatch.",
    };
  },

  async createShipment() {
    return {
      provider: "MANUAL",
      trackingNumber: null,
      carrier: null,
    };
  },
};
