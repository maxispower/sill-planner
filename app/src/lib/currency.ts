/* Starting currency from the person's region, until they pick one in Money. */

export const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AUD", "NZD", "CAD"] as const;

const EURO = new Set(
  "AT BE HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES MC SM VA AD ME XK".split(" "),
);
const BY_REGION: Record<string, string> = { IN: "INR", US: "USD", GB: "GBP", AU: "AUD", NZ: "NZD", CA: "CAD" };

/* Time zone is the best hint: many people in India use an en-US browser. */
const EURO_ZONES =
  /^Europe\/(?:Vienna|Brussels|Zagreb|Nicosia|Tallinn|Helsinki|Paris|Berlin|Busingen|Athens|Dublin|Rome|Riga|Vilnius|Luxembourg|Malta|Amsterdam|Lisbon|Bratislava|Ljubljana|Madrid|Monaco|San_Marino|Vatican|Andorra|Podgorica)$|^Atlantic\/(?:Madeira|Azores|Canary)$/;
const CANADA_ZONES =
  /^America\/(?:Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Glace_Bay|Goose_Bay|Whitehorse|Dawson|Dawson_Creek|Fort_Nelson|Creston|Cambridge_Bay|Inuvik|Iqaluit|Rankin_Inlet|Resolute|Swift_Current|Atikokan|Blanc-Sablon|Nipigon|Thunder_Bay|Rainy_River|Yellowknife|Pangnirtung)$/;

function fromZone(zone: string) {
  if (/^Asia\/(?:Kolkata|Calcutta)$/.test(zone)) return "INR";
  if (/^Europe\/(?:London|Belfast)$|^Europe\/(?:Jersey|Guernsey|Isle_of_Man)$/.test(zone)) return "GBP";
  if (/^Australia\//.test(zone)) return "AUD";
  if (/^(?:Pacific\/(?:Auckland|Chatham)|Antarctica\/McMurdo)$/.test(zone)) return "NZD";
  if (CANADA_ZONES.test(zone)) return "CAD";
  if (EURO_ZONES.test(zone)) return "EUR";
  if (/^(?:America\/(?:New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Adak|Metlakatla|Yakutat|Menominee|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)|Pacific\/Honolulu|US\/.+)$/.test(zone))
    return "USD";
  return undefined;
}

function fromLocale(tag: string) {
  try {
    const region = new Intl.Locale(tag).maximize().region ?? "";
    return BY_REGION[region] ?? (EURO.has(region) ? "EUR" : undefined);
  } catch {
    return undefined;
  }
}

export function regionCurrency(
  zone: string = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "",
  locales: readonly string[] = typeof navigator !== "undefined" ? navigator.languages ?? [navigator.language] : [],
) {
  /* Only trust a locale that names its region ("en-GB"), not bare "en". */
  const named = locales.filter((l) => /[-_][A-Za-z]{2}\b/.test(l));
  return fromZone(zone) ?? named.map(fromLocale).find(Boolean) ?? "USD";
}

/** The currency to show: the one picked in Money, else the region's. */
export function currencyOf(settings: { currency?: string }) {
  return settings.currency ?? regionCurrency();
}
