import React, { useMemo } from "react";
import { useNavigate } from "react-router";
import { useLang } from "../components/LanguageContext";
import { motion } from "motion/react";
import {
  Brain,
  Magnet,
  Network,
  Layers,
  Snowflake,
  Trophy,
  ArrowRight,
} from "lucide-react";

const modules = [
  { key: "m1Title", icon: Brain, color: "bg-blue-500", duration: "m1Duration" },
  { key: "m2Title", icon: Magnet, color: "bg-red-500", duration: "m2Duration" },
  { key: "m3Title", icon: Network, color: "bg-purple-500", duration: "m3Duration" },
  { key: "m4Title", icon: Layers, color: "bg-green-500", duration: "m4Duration" },
  { key: "m5Title", icon: Snowflake, color: "bg-orange-500", duration: "m5Duration" },
  { key: "m6Title", icon: Trophy, color: "bg-yellow-500", duration: "m6Duration" },
];

export function Landing() {
  const { t } = useLang();
  const navigate = useNavigate();
  const lastRoute = useMemo(() => {
    try {
      const saved = localStorage.getItem("physicsml-last-route");
      return saved && saved.startsWith("/module/") ? saved : null;
    } catch {
      return null;
    }
  }, []);
  const lastModule = lastRoute ? Number(lastRoute.split("/").pop()) : null;
  const canContinue = lastRoute !== null && lastModule !== null && !Number.isNaN(lastModule);

  return (
    <div className="min-h-full flex flex-col">
      {/* Hero */}
      <section className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="mb-4" data-testid="module-title">{t("appTitle")}</h1>
          <p className="text-muted-foreground max-w-xl mx-auto mb-2">
            {t("landingHero")}
          </p>
          <p className="text-sm text-muted-foreground mb-8">
            {t("landingDesc")}
          </p>
          <button
            onClick={() => navigate("/module/1")}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
          >
            {t("startLearning")}
            <ArrowRight className="w-4 h-4" />
          </button>
          {canContinue && (
            <button
              onClick={() => navigate(lastRoute!)}
              className="mt-3 inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-border bg-card hover:bg-accent transition-colors"
            >
              {t("continueModule", { module: lastModule })}
            </button>
          )}
        </motion.div>
      </section>

      {/* Features */}
      <section className="px-6 pb-6">
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3 mb-12">
          {[t("landingFeature1"), t("landingFeature2"), t("landingFeature3"), t("landingFeature4")].map(
            (f, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-3 rounded-lg bg-muted/50"
              >
                <div className="w-2 h-2 rounded-full bg-primary shrink-0" />
                <span className="text-sm">{f}</span>
              </div>
            )
          )}
        </div>
      </section>

      {/* Module Cards */}
      <section className="px-6 pb-16">
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((m, i) => {
            const Icon = m.icon;
            return (
              <motion.button
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => navigate(`/module/${i + 1}`)}
                className="flex flex-col items-start gap-3 p-5 rounded-xl border border-border bg-card hover:shadow-md transition-shadow text-left"
              >
                <div className={`w-10 h-10 rounded-lg ${m.color} flex items-center justify-center`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">
                    {t("module")} {i + 1} · {t(m.duration)}
                  </p>
                  <p className="text-sm">{t(m.key)}</p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
