import { regionCurrency } from "../src/lib/currency.ts";
import assert from "node:assert/strict";
const cases = [
  ["Asia/Kolkata", ["en-US", "en"], "INR"], ["Asia/Calcutta", [], "INR"], ["America/New_York", ["en-US"], "USD"],
  ["America/Los_Angeles", ["es-US"], "USD"], ["Europe/London", ["en-GB"], "GBP"], ["Europe/Berlin", ["de-DE"], "EUR"],
  ["Europe/Paris", ["en-US"], "EUR"], ["Australia/Sydney", ["en-AU"], "AUD"], ["Pacific/Auckland", ["en"], "NZD"],
  ["America/Toronto", ["en-CA"], "CAD"], ["America/Vancouver", ["en-US"], "CAD"],
  ["Asia/Tokyo", ["ja-JP"], "USD"], ["Asia/Dubai", ["en-IN"], "INR"], ["UTC", ["fr-FR"], "EUR"], ["UTC", ["en"], "USD"], ["", [], "USD"],
];
for (const [zone, langs, want] of cases) assert.equal(regionCurrency(zone, langs), want, zone + " " + langs);
console.log(cases.length, "passed");
