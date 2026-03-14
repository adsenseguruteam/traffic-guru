import { store } from "./store.js";

const VALID_KEYS: Record<string, { tier: string; expiresAt: string | null }> = {
  "DEMO-1234-5678-9012": { tier: "starter", expiresAt: "2027-12-31T23:59:59Z" },
  "PRO-ABCD-EFGH-IJKL": { tier: "professional", expiresAt: "2027-12-31T23:59:59Z" },
  "ENT-XXXX-YYYY-ZZZZ": { tier: "enterprise", expiresAt: null },
};

export interface LicenseVerifyResult {
  valid: boolean;
  tier: string | null;
  expiresAt: string | null;
  message: string;
}

export async function verifyLicense(key: string): Promise<LicenseVerifyResult> {
  const trimmedKey = key.trim().toUpperCase();

  // Try to call an external verification API first (if available), else fallback to local
  try {
    const apiUrl = process.env["LICENSE_API_URL"];
    if (apiUrl) {
      const resp = await fetch(`${apiUrl}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: trimmedKey }),
        signal: AbortSignal.timeout(5000),
      });
      if (resp.ok) {
        const data = (await resp.json()) as any;
        if (data.valid) {
          return {
            valid: true,
            tier: data.tier ?? "standard",
            expiresAt: data.expiresAt ?? null,
            message: "License verified via server.",
          };
        } else {
          return {
            valid: false,
            tier: null,
            expiresAt: null,
            message: data.message ?? "Invalid license key.",
          };
        }
      }
    }
  } catch {
    // Fall through to local check
  }

  // Local fallback verification
  const entry = VALID_KEYS[trimmedKey];
  if (!entry) {
    return {
      valid: false,
      tier: null,
      expiresAt: null,
      message: "Invalid license key. Use DEMO-1234-5678-9012 to try.",
    };
  }

  if (entry.expiresAt) {
    const exp = new Date(entry.expiresAt).getTime();
    if (Date.now() > exp) {
      return {
        valid: false,
        tier: entry.tier,
        expiresAt: entry.expiresAt,
        message: "License key has expired.",
      };
    }
  }

  return {
    valid: true,
    tier: entry.tier,
    expiresAt: entry.expiresAt,
    message: "License activated successfully.",
  };
}

export function activateLicense(key: string, tier: string, expiresAt: string | null): void {
  store.license = {
    activated: true,
    key,
    expiresAt,
    tier,
  };
}
