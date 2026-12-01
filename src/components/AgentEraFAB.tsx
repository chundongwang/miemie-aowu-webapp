"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale } from "@/context/LocaleContext";

// The essay is the self-contained static page at /public/agent-era/index.html,
// shown full-screen in an iframe. It carries its own EN/中文 versions and picks
// one from the browser language (or the reader's last choice) on load.
// Re-import a new version with: python3 scripts/import-agent-era.py <file>.
// `embed=1` hides the EN/中文 buttons in the page's navigation dock; the switch in our header bar
// drives the hidden buttons instead, so the page keeps all of its own logic.
const PAGE_URL = "/agent-era/index.html?embed=1";

type PageLang = "en" | "zh";

const COPY = {
  en: { fabLabel: "Personal Computing in the Agent Era", title: "Personal Computing in the Agent Era", close: "Close" },
  zh: { fabLabel: "智能体时代的个人计算", title: "智能体时代的个人计算", close: "关闭" },
} as const;

const PAGE_TITLE: Record<PageLang, string> = {
  en: "Personal Computing in the Agent Era",
  zh: "智能体时代的个人计算",
};

export default function AgentEraFAB() {
  const locale = useLocale();
  const t = COPY[locale] ?? COPY.en;
  const [open, setOpen] = useState(false);
  const [pageLang, setPageLang] = useState<PageLang | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Read which language the page chose for itself (browser language or stored choice).
  const syncLang = useCallback(() => {
    const doc = frameRef.current?.contentDocument;
    const pressed = doc?.querySelector<HTMLButtonElement>('.dock-lang button[aria-pressed="true"]');
    const l = pressed?.getAttribute("data-l");
    if (l === "en" || l === "zh") setPageLang(l);
  }, []);

  const switchLang = (l: PageLang) => {
    const doc = frameRef.current?.contentDocument;
    doc?.querySelector<HTMLButtonElement>(`.dock-lang button[data-l="${l}"]`)?.click();
    setPageLang(l);
  };

  const headerTitle = pageLang ? PAGE_TITLE[pageLang] : t.title;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label={t.fabLabel}
        title={t.fabLabel}
        className="w-14 h-14 rounded-full shadow-lg active:scale-95 transition-transform flex items-center justify-center bg-[#276f62] hover:bg-[#1f5a4f]"
      >
        <span className="text-2xl font-serif italic text-white leading-none" aria-hidden="true">λ</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-[#f8f7f3]" role="dialog" aria-modal="true" aria-label={headerTitle}>
          <div
            className="flex items-center justify-between gap-3 px-4 bg-[#18272e] text-white shrink-0"
            style={{ paddingTop: "env(safe-area-inset-top)", minHeight: "calc(2.75rem + env(safe-area-inset-top))" }}
          >
            <span className="text-sm font-semibold truncate">{headerTitle}</span>
            <div className="flex items-center gap-2 shrink-0">
              <div
                role="group"
                aria-label="Language / 语言"
                className="flex items-center gap-0.5 p-0.5 rounded-full bg-white/15 text-xs font-semibold"
              >
                {(["en", "zh"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    lang={l === "zh" ? "zh-Hans" : "en"}
                    aria-pressed={pageLang === l}
                    onClick={() => switchLang(l)}
                    className={
                      "px-2.5 py-1 rounded-full leading-none transition-colors " +
                      (pageLang === l ? "bg-white text-[#18272e]" : "text-white/80 hover:text-white")
                    }
                  >
                    {l === "zh" ? "中文" : "EN"}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label={t.close}
                className="text-xl leading-none px-2 py-1 -mr-2 text-white/80 hover:text-white"
              >
                ✕
              </button>
            </div>
          </div>
          {/* The wrapper scrolls on iOS, where the iframe itself grows to its content height. */}
          <div className="flex-1 min-h-0 overflow-auto" style={{ WebkitOverflowScrolling: "touch" }}>
            <iframe
              ref={frameRef}
              src={PAGE_URL}
              title={headerTitle}
              onLoad={syncLang}
              className="block w-full h-full border-0"
            />
          </div>
        </div>
      )}
    </>
  );
}
