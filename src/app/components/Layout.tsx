import React, { useEffect } from "react";
import { Outlet, useNavigate, useLocation } from "react-router";
import { useLang } from "./LanguageContext";
import { ChevronLeft, ChevronRight, Home, Globe } from "lucide-react";

const moduleRoutes = [
  "/module/2",
  "/module/3",
];

const moduleKeys = ["m2Title", "m3Title"];
const moduleNumbers = [2, 3];

export function Layout() {
  const { lang, setLang, t } = useLang();
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === "/";
  const currentModule = moduleRoutes.indexOf(location.pathname);

  useEffect(() => {
    if (location.pathname.startsWith("/module/")) {
      localStorage.setItem("physicsml-last-route", location.pathname);
    }
  }, [location.pathname]);

  return (
    <div className="size-full flex flex-col bg-background text-foreground">
      {/* Top Nav */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-border bg-card shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-accent transition-colors"
          >
            <Home className="w-4 h-4" />
            <span className="hidden sm:inline">{t("appTitle")}</span>
          </button>
        </div>

        {/* Module Progress */}
        {!isHome && (
          <div className="flex items-center gap-1">
            {moduleRoutes.map((route, i) => (
              <button
                key={route}
                onClick={() => navigate(route)}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs transition-all ${
                  i === currentModule
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-accent"
                }`}
                title={t(moduleKeys[i])}
              >
                {moduleNumbers[i]}
              </button>
            ))}
          </div>
        )}

        {/* Language Toggle */}
        <button
          onClick={() => setLang(lang === "en" ? "ko" : "en")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted hover:bg-accent transition-colors"
          data-testid="lang-toggle"
        >
          <Globe className="w-3.5 h-3.5" />
          <span className="text-xs">{lang === "en" ? "EN | 한" : "한 | EN"}</span>
        </button>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>

      {/* Bottom Nav for modules */}
      {!isHome && (
        <footer className="flex items-center justify-between px-4 py-2 border-t border-border bg-card shrink-0">
          <button
            onClick={() =>
              currentModule > 0
                ? navigate(moduleRoutes[currentModule - 1])
                : navigate("/")
            }
            className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-muted hover:bg-accent transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="text-sm">{currentModule > 0 ? t("prev") : t("backToHome")}</span>
          </button>
          <span className="text-xs text-muted-foreground">
            {t("module")} {moduleNumbers[currentModule] ?? ""} · {currentModule + 1}/{moduleRoutes.length}
          </span>
          {currentModule < moduleRoutes.length - 1 ? (
            <button
              onClick={() => navigate(moduleRoutes[currentModule + 1])}
              className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
            >
              <span className="text-sm">{t("next")}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <div />
          )}
        </footer>
      )}
    </div>
  );
}
