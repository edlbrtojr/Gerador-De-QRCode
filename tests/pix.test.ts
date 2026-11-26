import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPixPayload, crc16Ccitt } from "../src/qr/pix.ts";

const base = {
  key: "123e4567-e12b-12d1-a456-426655440000",
  recipientName: "Fulano de Tal",
  city: "Brasília",
  amount: "",
  txid: "",
  description: "",
};

test("CRC16-CCITT-FALSE confere com o vetor padrão", () => {
  assert.equal(crc16Ccitt("123456789"), "29B1");
});

test("CRC confere com o exemplo do manual do BR Code (BCB)", () => {
  const body =
    "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440000" +
    "5204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304";
  assert.equal(crc16Ccitt(body), "1D3D");
});

test("payload mínimo tem estrutura TLV e CRC válido", () => {
  const payload = buildPixPayload(base);
  assert.ok(payload);
  assert.equal(
    payload.slice(0, -4),
    "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440000" +
      "5204000053039865802BR5913FULANO DE TAL6008BRASILIA62070503***6304",
  );
  assert.equal(payload.slice(-4), crc16Ccitt(payload.slice(0, -4)));
});

test("valor aceita vírgula e sai com duas casas", () => {
  const payload = buildPixPayload({ ...base, amount: "10,5" });
  assert.match(payload ?? "", /540510\.50/);
});

test("valor inválido ou zero é omitido", () => {
  const semValor = buildPixPayload(base);
  for (const amount of ["abc", "0", "-3"]) {
    assert.equal(buildPixPayload({ ...base, amount }), semValor);
  }
});

test("nome e cidade são truncados nos limites do BR Code", () => {
  const payload = buildPixPayload({
    ...base,
    recipientName: "A".repeat(40),
    city: "B".repeat(40),
  });
  assert.match(payload ?? "", new RegExp(`5925${"A".repeat(25)}6015${"B".repeat(15)}62`));
});

test("retorna null sem chave, nome ou cidade", () => {
  assert.equal(buildPixPayload({ ...base, key: " " }), null);
  assert.equal(buildPixPayload({ ...base, recipientName: "" }), null);
  assert.equal(buildPixPayload({ ...base, city: "" }), null);
});
