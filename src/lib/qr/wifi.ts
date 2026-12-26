export const WIFI_SECURITY_MODES = ["WPA", "WEP", "nopass"] as const;
export type WifiSecurityMode = (typeof WIFI_SECURITY_MODES)[number];

export interface WifiQrConfig {
  ssid: string;
  password?: string;
  security: WifiSecurityMode;
  hidden?: boolean;
}

/**
 * Escapes special characters required by the standard Wi-Fi QR URI format:
 * backslash, semicolon, comma, colon, and double quotes.
 */
export function escapeWifiField(value: string): string {
  return value.replaceAll(/([\\;,:"])/g, String.raw`\$1`);
}

function unescapeWifiField(value: string): string {
  return value.replaceAll(/\\([\\;,:"])/g, "$1");
}

/**
 * Builds a standard phone-scannable Wi-Fi auto-join QR payload:
 * e.g. WIFI:T:WPA;S:CafeGuest;P:secret123;;
 */
export function buildWifiQrPayload(config: WifiQrConfig): string {
  const ssid = config.ssid.trim();
  const security = config.security;
  const parts = [`T:${security}`, `S:${escapeWifiField(ssid)}`];

  if (security !== "nopass" && config.password) {
    parts.push(`P:${escapeWifiField(config.password)}`);
  }

  if (config.hidden) {
    parts.push("H:true");
  }

  return `WIFI:${parts.join(";")};;`;
}

export function isWifiQrPayload(payload: string): boolean {
  return payload.startsWith("WIFI:") && payload.endsWith(";;");
}

function splitWifiFields(body: string): string[] {
  const fields: string[] = [];
  let current = "";
  let escaped = false;

  for (const ch of body) {
    if (escaped) {
      current += `\\${ch}`;
      escaped = false;
    } else if (ch === "\\") {
      escaped = true;
    } else if (ch === ";") {
      if (current) fields.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  if (current) fields.push(current);
  return fields;
}

/**
 * Splits a Wi-Fi payload on unescaped semicolons and extracts its fields.
 */
export function parseWifiQrPayload(payload: string): WifiQrConfig | null {
  if (!isWifiQrPayload(payload)) return null;

  const map = new Map<string, string>();
  for (const entry of splitWifiFields(payload.slice(5, -2))) {
    const colonIdx = entry.indexOf(":");
    if (colonIdx === -1) continue;
    map.set(entry.slice(0, colonIdx), unescapeWifiField(entry.slice(colonIdx + 1)));
  }

  const ssid = map.get("S");
  if (!ssid) return null;

  const rawSecurity = map.get("T") ?? "WPA";
  const security: WifiSecurityMode =
    rawSecurity === "WEP" || rawSecurity === "nopass" ? rawSecurity : "WPA";

  return {
    ssid,
    password: map.get("P"),
    security,
    hidden: map.get("H") === "true",
  };
}

export function getWifiSecurityLabel(security: WifiSecurityMode): string {
  if (security === "nopass") return "Open (no password)";
  if (security === "WEP") return "WEP";
  return "WPA / WPA2";
}
