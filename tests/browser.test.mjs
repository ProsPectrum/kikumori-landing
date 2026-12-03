import assert from "node:assert/strict";
import { test } from "node:test";

import {
  getLinksHandoffHref,
  legacyRedirectLocation,
  parseAttribution,
  sourceIdFromAttribution,
  sourceIdFromLocation,
  trackingPath,
} from "../lib/attribution.js";
import {
  buildAndroidIntentUrl,
  buildInstagramIosHandoffUrl,
  classifyUserAgent,
  getExternalHandoff,
  getHandoffPageUrl,
  isCrawlerUserAgent,
} from "../lib/browser.js";

const home =
  "https://kikurae.com/?utm_source=instagram&utm_medium=bio&utm_campaign=bio&account=kikuraes";
const links =
  "https://kikurae.com/links?utm_source=instagram&utm_medium=bio&utm_campaign=bio&account=kikuraes";

const igIos =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 320.0.0.0.0";
const igAndroid =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 Instagram 320.0.0.0.0";
const fbIos =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/1.0]";
const ttIos =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 BytedanceWebview/1 TikTok 1.0";
const safari =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

test("query attribution is allowlisted and does not use the path", () => {
  assert.equal(sourceIdFromLocation("https://kikurae.com/s/ig-kikuraes"), "");
  assert.equal(sourceIdFromAttribution({ src: "ig", account: "kikuraes" }), "ig-kikuraes");
  assert.equal(
    sourceIdFromAttribution({
      utm_source: "instagram",
      account: "realkiorae",
      utm_campaign: "main",
    }),
    "ig-realkiorae",
  );
  assert.equal(
    sourceIdFromAttribution({ source: "x", account: "realkiorae" }),
    "x-realkiorae",
  );
  assert.equal(
    sourceIdFromAttribution({ utm_source: "spam", account: "kikuraes" }),
    "",
  );
  assert.equal(
    sourceIdFromAttribution({ utm_source: "instagram", account: "notreal" }),
    "",
  );
  assert.equal(parseAttribution("utm_source=instagram&account=kikuraes&utm_campaign=hacked").campaign, "main");
  assert.equal(
    trackingPath("x-realkiorae"),
    "/?utm_source=x&utm_medium=bio&utm_campaign=main&account=realkiorae",
  );
  assert.equal(
    legacyRedirectLocation("/s/x-realkiorae"),
    "/?utm_source=x&utm_medium=bio&utm_campaign=main&account=realkiorae",
  );
});

test("handoff target is /links and keeps allowlisted query", () => {
  assert.equal(getLinksHandoffHref(home), links);
  assert.equal(getLinksHandoffHref("https://kikurae.com/s/ig-kikuraes"), links.replace("utm_campaign=bio", "utm_campaign=main"));
  assert.equal(getHandoffPageUrl("https://onlyfans.com/kikumori/c41"), "");
});

test("Instagram iOS uses extbrowser with the encoded /links URL", () => {
  const target = getLinksHandoffHref(home);
  const plan = getExternalHandoff({ userAgent: igIos, href: target });
  assert.equal(plan.type, "scheme");
  assert.equal(plan.schemeUrl, buildInstagramIosHandoffUrl(links));
  assert.equal(plan.schemeUrl.includes(encodeURIComponent(links)), true);
  assert.equal(plan.schemeUrl.includes("%2Flinks"), true);
  assert.equal(plan.schemeUrl.includes("onlyfans"), false);
});

test("Android in-app browsers use HTTPS intent to /links", () => {
  const target = getLinksHandoffHref(home);
  const plan = getExternalHandoff({ userAgent: igAndroid, href: target });
  assert.equal(plan.type, "scheme");
  assert.equal(plan.schemeUrl, buildAndroidIntentUrl(links));
  assert.match(plan.schemeUrl, /^intent:\/\/kikurae.com\/links\?utm_source=instagram&utm_medium=bio&utm_campaign=bio&account=kikuraes#Intent;/);
  assert.match(plan.schemeUrl, /scheme=https;/);
  assert.equal(plan.schemeUrl.includes("onlyfans"), false);
});

test("Facebook and TikTok iOS skip private schemes and fall back", () => {
  assert.equal(getExternalHandoff({ userAgent: fbIos, href: links }).type, "fallback");
  assert.equal(getExternalHandoff({ userAgent: fbIos, href: links }).schemeUrl, "");
  assert.equal(getExternalHandoff({ userAgent: ttIos, href: links }).type, "fallback");
});

test("Safari, Chrome, and crawlers do not hand off", () => {
  assert.equal(classifyUserAgent(safari).inAppBrowser, false);
  assert.equal(getExternalHandoff({ userAgent: safari, href: links }).type, "none");
  assert.equal(
    getExternalHandoff({
      userAgent: "Mozilla/5.0 Chrome/120.0.0.0",
      href: links,
    }).type,
    "none",
  );
  assert.equal(isCrawlerUserAgent("facebookexternalhit/1.1"), true);
  assert.equal(
    getExternalHandoff({
      userAgent: "facebookexternalhit/1.1",
      href: links,
    }).type,
    "none",
  );
});
