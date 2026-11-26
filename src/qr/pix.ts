export interface PixPayloadInput {
  key: string;
  recipientName: string;
  city: string;
  amount: string;
  txid: string;
  description: string;
}

function onlyAsciiUpper(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 $%*+\-./:]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

function normalizeName(value: string): string {
  return onlyAsciiUpper(value).slice(0, 25);
}

function normalizeCity(value: string): string {
  return onlyAsciiUpper(value).slice(0, 15);
}

function normalizeTxid(value: string): string {
  const cleaned = onlyAsciiUpper(value).replace(/[^A-Z0-9]/g, "");
  return (cleaned || "***").slice(0, 25);
}

function normalizeAmount(value: string): string {
  const num = Number(String(value).replace(",", "."));
  if (!Number.isFinite(num) || num <= 0) return "";
  return num.toFixed(2);
}

function tlv(id: string, value: string): string {
  const len = String(value.length).padStart(2, "0");
  return `${id}${len}${value}`;
}

/**
 * CRC16-CCITT-FALSE (polinômio 0x1021, valor inicial 0xFFFF), exigido pelo campo 63
 * do BR Code (Manual de Padrões para Iniciação do Pix, BCB). Exportado para teste.
 */
export function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = (crc << 1) ^ 0x1021;
      } else {
        crc <<= 1;
      }
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function buildPixPayload(input: PixPayloadInput): string | null {
  const key = input.key.trim();
  const name = normalizeName(input.recipientName);
  const city = normalizeCity(input.city);
  if (!key || !name || !city) return null;

  const description = onlyAsciiUpper(input.description).slice(0, 72);
  const amount = normalizeAmount(input.amount);
  const txid = normalizeTxid(input.txid);

  const merchantAccountInfo = [
    tlv("00", "br.gov.bcb.pix"),
    tlv("01", key),
    ...(description ? [tlv("02", description)] : []),
  ].join("");

  const body = [
    tlv("00", "01"),
    tlv("26", merchantAccountInfo),
    tlv("52", "0000"),
    tlv("53", "986"),
    ...(amount ? [tlv("54", amount)] : []),
    tlv("58", "BR"),
    tlv("59", name),
    tlv("60", city),
    tlv("62", tlv("05", txid)),
    "6304",
  ].join("");

  return `${body}${crc16Ccitt(body)}`;
}
