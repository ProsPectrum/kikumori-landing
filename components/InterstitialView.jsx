"use client";

import { getLinksHandoffHref } from "@/lib/attribution";
import { getClientBrowserInfo } from "@/lib/browser";
import { InAppHandoffProvider, useInAppHandoff } from "./InAppHandoff";
import ProfileHeader from "./ProfileHeader";

function InterstitialBody({ creator }) {
  const handoff = useInAppHandoff();

  function openInBrowser() {
    const info = getClientBrowserInfo();
    if (info.inAppBrowser) {
      handoff?.tryHandoff?.({ manual: true });
      return;
    }
    const target = getLinksHandoffHref(window.location.href);
    if (target) window.location.assign(target);
  }

  return (
    <main className="min-h-dvh bg-white text-black">
      <ProfileHeader creator={creator} />
      <div className="mx-auto flex w-full max-w-md flex-col items-center px-6 pb-16">
        <button
          type="button"
          onClick={openInBrowser}
          className="mt-8 w-full rounded-full bg-black px-5 py-4 text-[17px] font-bold text-white transition active:scale-[0.99]"
        >
          {handoff?.inApp ? "Open In Browser" : "Click It"}
        </button>
        <p className="mt-4 min-h-5 text-sm text-neutral-400" role="status">
          {handoff?.status || ""}
        </p>
      </div>
    </main>
  );
}

export default function InterstitialView({ creator }) {
  return (
    <InAppHandoffProvider fallbackModal={false}>
      <InterstitialBody creator={creator} />
    </InAppHandoffProvider>
  );
}
