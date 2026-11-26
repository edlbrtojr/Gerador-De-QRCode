import { test } from "node:test";
import assert from "node:assert/strict";
import { buildWifiPayload } from "../src/qr/wifi.ts";

test("gera payload WPA", () => {
  assert.equal(
    buildWifiPayload({ ssid: "Casa", password: "senha123", security: "WPA", hidden: false }),
    "WIFI:S:Casa;T:WPA;P:senha123;H:false;;",
  );
});

test("rede aberta não inclui senha", () => {
  assert.equal(
    buildWifiPayload({ ssid: "Café", password: "ignorada", security: "nopass", hidden: true }),
    "WIFI:S:Café;T:nopass;H:true;;",
  );
});

test("escapa caracteres especiais", () => {
  assert.equal(
    buildWifiPayload({ ssid: 'a;b,c:d"e\\f', password: "x;y", security: "WPA", hidden: false }),
    'WIFI:S:a\\;b\\,c\\:d\\"e\\\\f;T:WPA;P:x\\;y;H:false;;',
  );
});

test("retorna null sem SSID", () => {
  assert.equal(buildWifiPayload({ ssid: "  ", password: "", security: "WPA", hidden: false }), null);
});
