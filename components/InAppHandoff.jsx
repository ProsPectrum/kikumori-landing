"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { getExternalHandoffHref } from "@/lib/attribution";
import {
  HANDOFF_SESSION_KEY,
  HANDOFF_WATCH_MS,
  getClientBrowserInfo,
  getExternalHandoff,
  getHandoffPageUrl,
  isCrawlerUserAgent,
  isIosUserAgent,
} from "@/lib/browser";
import InAppBrowserModal from "./InAppBrowserModal";

const InAppHandoffContext = createContext(null);

function sessionScope() {
  const path = window.location.pathname.replace(/\/$/, "") || "/";
  return path.startsWith("/s/") ? "/" : path;
}

function flagKey() {
  return `${HANDOFF_SESSION_KEY}:${sessionScope()}`;
}

function readSessionFlag() {
  try {
    return sessionStorage.getItem(flagKey()) || "";
  } catch {
    return "";
  }
}

function writeSessionFlag(value) {
  try {
    sessionStorage.setItem(flagKey(), value);
  } catch {
    /* private mode */
  }
}

export function resolveHandoffTarget() {
  if (typeof window === "undefined") return "";
  return (
    getExternalHandoffHref(window.location.href) ||
    getHandoffPageUrl(window.location.href) ||
    window.location.href
  );
}

export function InAppHandoffProvider({
  children,
  auto = true,
  fallbackModal = true,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [pageUrl, setPageUrl] = useState("");
  const [canRetry, setCanRetry] = useState(false);
  const [inApp, setInApp] = useState(false);
  const [status, setStatus] = useState("");
  const leftRef = useRef(false);
  const timerRef = useRef(0);
  const listenersRef = useRef({ markLeft: null, onPageHide: null });

  const stopWatch = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = 0;
    }
    const { markLeft, onPageHide } = listenersRef.current;
    if (markLeft) document.removeEventListener("visibilitychange", markLeft);
    if (onPageHide) window.removeEventListener("pagehide", onPageHide);
    listenersRef.current = { markLeft: null, onPageHide: null };
  }, []);

  const startWatch = useCallback(() => {
    stopWatch();
    leftRef.current = false;

    const markLeft = () => {
      if (document.visibilityState === "hidden") leftRef.current = true;
    };
    const onPageHide = () => {
      leftRef.current = true;
    };
    listenersRef.current = { markLeft, onPageHide };
    document.addEventListener("visibilitychange", markLeft);
    window.addEventListener("pagehide", onPageHide);

    timerRef.current = window.setTimeout(() => {
      stopWatch();
      if (!leftRef.current) {
        setPageUrl(resolveHandoffTarget());
        setStatus("");
        if (!fallbackModal) {
          writeSessionFlag("");
          return;
        }
        writeSessionFlag("shown");
        setModalOpen(true);
      }
    }, HANDOFF_WATCH_MS);
  }, [fallbackModal, stopWatch]);

  const launchScheme = useCallback((schemeUrl) => {
    if (!schemeUrl) return;
    window.location.assign(schemeUrl);
  }, []);

  const tryHandoff = useCallback(
    ({ manual = false } = {}) => {
      const href = resolveHandoffTarget();
      const plan = getExternalHandoff({
        userAgent: navigator.userAgent,
        href,
      });
      setPageUrl(plan.pageUrl || href);
      setCanRetry(Boolean(plan.schemeUrl));

      if (plan.type === "none") {
        setStatus("");
        return plan;
      }

      setStatus(
        isIosUserAgent(navigator.userAgent)
          ? "Opening Safari..."
          : "Opening browser...",
      );

      if (plan.type === "fallback") {
        setStatus("");
        if (fallbackModal) {
          writeSessionFlag("shown");
          setModalOpen(true);
        }
        return plan;
      }

      if (manual || !fallbackModal) {
        setModalOpen(false);
        launchScheme(plan.schemeUrl);
        startWatch();
        return plan;
      }

      const flag = readSessionFlag();
      if (flag === "shown") {
        setStatus("");
        if (fallbackModal) setModalOpen(true);
        return plan;
      }

      if (flag !== "pending") {
        writeSessionFlag("pending");
        launchScheme(plan.schemeUrl);
      }
      startWatch();
      return plan;
    },
    [fallbackModal, launchScheme, startWatch],
  );

  useEffect(() => {
    const info = getClientBrowserInfo();
    setInApp(info.inAppBrowser);
    setPageUrl(resolveHandoffTarget());
    if (!auto) return undefined;
    if (isCrawlerUserAgent(navigator.userAgent)) return undefined;
    if (!info.inAppBrowser) return undefined;
    tryHandoff({ manual: false });
    return stopWatch;
  }, [auto, tryHandoff, stopWatch]);

  const openFallback = useCallback(() => {
    const href = resolveHandoffTarget();
    const plan = getExternalHandoff({
      userAgent: navigator.userAgent,
      href,
    });
    setPageUrl(plan.pageUrl || href);
    setCanRetry(Boolean(plan.schemeUrl));
    setModalOpen(true);
  }, []);

  const retry = useCallback(() => {
    tryHandoff({ manual: true });
  }, [tryHandoff]);

  return (
    <InAppHandoffContext.Provider
      value={{
        inApp,
        openFallback,
        retry,
        tryHandoff,
        pageUrl: pageUrl || resolveHandoffTarget(),
        status,
      }}
    >
      {children}
      {fallbackModal ? (
        <InAppBrowserModal
          open={modalOpen}
          onClose={() => {
            stopWatch();
            writeSessionFlag("shown");
            setStatus("");
            setModalOpen(false);
          }}
          pageUrl={pageUrl}
          onTryAgain={canRetry ? retry : undefined}
        />
      ) : null}
    </InAppHandoffContext.Provider>
  );
}

export function useInAppHandoff() {
  return useContext(InAppHandoffContext);
}
