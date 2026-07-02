export interface WifiPayloadInput {
  ssid: string;
  password: string;
  security: "WPA" | "WEP" | "nopass";
  hidden: boolean;
}

function escapeWifiValue(value: string): string {
  // Escape characters that would break the WIFI: format
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/:/g, "\\:")
    .replace(/"/g, '\\"');
}

export function buildWifiPayload(input: WifiPayloadInput): string | null {
  const ssid = input.ssid.trim();
  if (!ssid) return null;

  const security = input.security || "WPA";
  const hidden = input.hidden ? "true" : "false";

  const parts: string[] = [
    `S:${escapeWifiValue(ssid)}`,
    `T:${security}`,
  ];

  if (security !== "nopass") {
    parts.push(`P:${escapeWifiValue(input.password)}`);
  }

  parts.push(`H:${hidden}`);

  return `WIFI:${parts.join(";")};;`;
}
