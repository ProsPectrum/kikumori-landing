import { cookies, headers } from "next/headers";

import InterstitialView from "@/components/InterstitialView";
import { trackEvent } from "@/lib/analytics";
import { getCreatorProfile } from "@/lib/publicProfile";
import { getClientIp } from "@/lib/requestIp";
import { enforceRateLimit } from "@/lib/rateLimit";
import { resolveSourceId } from "@/lib/resolveSource";
import { recordPageView } from "@/lib/stats";
import { SOURCE_COOKIE } from "@/lib/trafficSources";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }) {
  const params = await searchParams;
  const jar = await cookies();
  const fromQuery = resolveSourceId({ searchParams: params, cookieValue: "" });
  const sourceId =
    fromQuery ||
    resolveSourceId({
      searchParams: params,
      cookieValue: jar.get(SOURCE_COOKIE)?.value,
    });

  if (fromQuery) {
    const headerList = await headers();
    const ip = getClientIp({ headers: headerList });
    const limited = await enforceRateLimit({
      key: `src:${ip}`,
      limit: 60,
      windowSeconds: 60,
    });
    if (limited.allowed) {
      await recordPageView(fromQuery);
    }
    await trackEvent({
      event: "landing_view",
      source: fromQuery,
      campaign: "",
      userAgent: headerList.get("user-agent") || "",
    });
  }

  return <InterstitialView creator={getCreatorProfile(sourceId)} />;
}
