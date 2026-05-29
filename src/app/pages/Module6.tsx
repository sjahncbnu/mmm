import React, { useEffect, useState } from "react";
import { useLang } from "../components/LanguageContext";
import { motion } from "motion/react";
import { Sparkles, BookOpen, CheckCircle, XCircle, Award, ExternalLink } from "lucide-react";

const quizQuestionsEN = [
  { q: "What does a neural network learn by adjusting?", options: ["Its weights and biases", "The training data", "The loss function", "The learning rate"], answer: 0 },
  { q: "What is an 'order parameter' in the Ising model?", options: ["Temperature", "Energy", "Magnetization", "Spin value"], answer: 2 },
  { q: "Why can a neural network detect the phase transition without knowing physics?", options: ["It memorizes all configs", "It learns the magnetization pattern from data", "It uses the Curie temperature formula", "It runs Monte Carlo internally"], answer: 1 },
  { q: "What is Hebbian learning?", options: ["Backpropagation", "Neurons that fire together wire together", "Random weight initialization", "Gradient descent"], answer: 1 },
  { q: "The Hopfield energy function is mathematically similar to:", options: ["Newton's laws", "The Ising Hamiltonian", "Maxwell's equations", "Schrödinger's equation"], answer: 1 },
  { q: "What causes 'frustration' in a spin glass?", options: ["High temperature", "Contradictory coupling constraints", "Too many spins", "Weak magnetic field"], answer: 1 },
  { q: "Which paper demonstrated ML can detect phase transitions?", options: ["Carrasquilla & Melko (2017)", "Hinton & Salakhutdinov (2006)", "LeCun et al. (1989)", "Goodfellow et al. (2014)"], answer: 0 },
];

const quizQuestionsKO = [
  { q: "신경망은 무엇을 조정하여 학습하나요?", options: ["가중치와 편향", "훈련 데이터", "손실 함수", "학습률"], answer: 0 },
  { q: "이징 모델에서 '질서 매개변수'란?", options: ["온도", "에너지", "자화", "스핀 값"], answer: 2 },
  { q: "신경망이 물리학을 모르면서 상전이를 감지할 수 있는 이유는?", options: ["모든 구성을 암기", "데이터로부터 자화 패턴 학습", "큐리 온도 공식 사용", "내부적으로 몬테카를로 실행"], answer: 1 },
  { q: "헵 학습이란?", options: ["역전파", "함께 발화하는 뉴런은 함께 연결됨", "무작위 가중치 초기화", "경사 하강법"], answer: 1 },
  { q: "홉필드 에너지 함수는 수학적으로 무엇과 유사한가요?", options: ["뉴턴의 법칙", "이징 해밀토니안", "맥스웰 방정식", "슈뢰딩거 방정식"], answer: 1 },
  { q: "스핀 글라스에서 '좌절'의 원인은?", options: ["높은 온도", "모순된 결합 조건", "너무 많은 스핀", "약한 자기장"], answer: 1 },
  { q: "ML이 상전이를 감지할 수 있음을 보여준 논문은?", options: ["Carrasquilla & Melko (2017)", "Hinton & Salakhutdinov (2006)", "LeCun et al. (1989)", "Goodfellow et al. (2014)"], answer: 0 },
];

export function Module6() {
  const { t, lang } = useLang();
  const [answers, setAnswers] = useState<(number | null)[]>(() => {
    try {
      const saved = localStorage.getItem("physicsml-m6-quiz");
      if (!saved) return Array(7).fill(null);
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed?.answers) && parsed.answers.length === 7
        ? parsed.answers
        : Array(7).fill(null);
    } catch {
      return Array(7).fill(null);
    }
  });
  const [submitted, setSubmitted] = useState(() => {
    try {
      const saved = localStorage.getItem("physicsml-m6-quiz");
      if (!saved) return false;
      const parsed = JSON.parse(saved);
      return Boolean(parsed?.submitted);
    } catch {
      return false;
    }
  });
  const [expandedArea, setExpandedArea] = useState<number | null>(null);

  const questions = lang === "ko" ? quizQuestionsKO : quizQuestionsEN;
  const score = submitted ? answers.filter((a, i) => a === questions[i].answer).length : 0;

  useEffect(() => {
    localStorage.setItem("physicsml-m6-quiz", JSON.stringify({ answers, submitted }));
  }, [answers, submitted]);

  const areas = [
    {
      key: "m6Area1",
      descKey: "m6Area1Desc",
      detailKey: "m6Area1Detail",
      icon: "🔬",
      color: "bg-blue-500/10 border-blue-500/30",
      citation: "Carrasquilla & Melko, Nature Physics 13, 431-434 (2017)",
      citationUrl: "https://www.nature.com/articles/nphys4035",
      learnMoreUrl: "https://arxiv.org/abs/1605.01735",
    },
    {
      key: "m6Area2",
      descKey: "m6Area2Desc",
      detailKey: "m6Area2Detail",
      icon: "⚛️",
      color: "bg-purple-500/10 border-purple-500/30",
      citation: "Torlai et al., Nature Physics 14, 447-450 (2018)",
      citationUrl: "https://www.nature.com/articles/s41567-018-0048-5",
      learnMoreUrl: "https://arxiv.org/abs/1703.05334",
    },
    {
      key: "m6Area3",
      descKey: "m6Area3Desc",
      detailKey: "m6Area3Detail",
      icon: "🧬",
      color: "bg-green-500/10 border-green-500/30",
      citation: "Deringer, Caro & Csanyi, Nature Communications 11, 5461 (2020)",
      citationUrl: "https://www.nature.com/articles/s41467-020-19168-z",
      learnMoreUrl: "https://www.nature.com/articles/s41467-020-19168-z",
    },
    {
      key: "m6Area4",
      descKey: "m6Area4Desc",
      detailKey: "m6Area4Detail",
      icon: "💥",
      color: "bg-red-500/10 border-red-500/30",
      citation: "Qu & Gouskos, Physical Review D 101, 056019 (2020)",
      citationUrl: "https://journals.aps.org/prd/abstract/10.1103/PhysRevD.101.056019",
      learnMoreUrl: "https://arxiv.org/abs/1905.13639",
    },
    {
      key: "m6Area5",
      descKey: "m6Area5Desc",
      detailKey: "m6Area5Detail",
      icon: "🌊",
      color: "bg-yellow-500/10 border-yellow-500/30",
      citation: "George & Huerta, Physics Letters B 778, 64-70 (2018)",
      citationUrl: "https://www.sciencedirect.com/science/article/pii/S037026931730891X",
      learnMoreUrl: "https://arxiv.org/abs/1701.00008",
    },
  ];

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <div className="mb-6">
        <h2>{t("m6Title")}</h2>
        <p className="text-sm text-muted-foreground">{t("m6Subtitle")}</p>
      </div>

      {/* Research Reveal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="p-6 rounded-xl border border-yellow-500/30 bg-yellow-500/5 mb-6 text-center"
      >
        <Sparkles className="w-8 h-8 mx-auto mb-3 text-yellow-500" />
        <h3 className="mb-2">{t("m6Reveal")}</h3>
        <p className="text-sm text-muted-foreground italic mb-2">{t("m6Paper")}</p>
        <p className="text-sm text-muted-foreground">{t("m6Timeline")}</p>
      </motion.div>

      {/* Research Areas */}
      <div className="mb-8">
        <h3 className="mb-4">{t("m6ResearchAreas")}</h3>
        <div className="space-y-2">
          {areas.map((area, i) => (
            <div key={i} className={`rounded-xl border ${area.color} transition-all`}>
              <button
                onClick={() => setExpandedArea(expandedArea === i ? null : i)}
                className="w-full text-left p-4"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">{area.icon}</span>
                  <span className="text-sm">{t(area.key)}</span>
                </div>
              </button>
              {expandedArea === i && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="px-4 pb-4 ml-10 text-sm text-muted-foreground space-y-3"
                >
                  <p>{t(area.descKey)}</p>
                  <p>{t(area.detailKey)}</p>
                  <div className="space-y-2 text-xs">
                    <p>
                      <span className="font-medium text-foreground">{t("m6CitationLabel")}:</span>{" "}
                      <a
                        href={area.citationUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline underline-offset-2"
                      >
                        {area.citation}
                      </a>
                    </p>
                    <a
                      href={area.learnMoreUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-foreground underline underline-offset-2"
                    >
                      {t("m6LearnMore")}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </motion.div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Quiz */}
      <div className="mb-8">
        <h3 className="mb-4 flex items-center gap-2">
          <BookOpen className="w-5 h-5" />
          {t("m6SelfCheck")}
        </h3>
        <div className="space-y-4">
          {questions.map((q, qi) => (
            <div key={qi} className="p-4 rounded-xl border border-border bg-card">
              <p className="text-sm mb-3">
                {qi + 1}. {q.q}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, oi) => {
                  const selected = answers[qi] === oi;
                  const correct = submitted && oi === q.answer;
                  const wrong = submitted && selected && oi !== q.answer;
                  return (
                    <button
                      key={oi}
                      onClick={() => {
                        if (submitted) return;
                        const next = [...answers];
                        next[qi] = oi;
                        setAnswers(next);
                      }}
                      className={`text-left text-sm px-3 py-2 rounded-lg border transition-colors ${
                        correct
                          ? "bg-green-500/10 border-green-500"
                          : wrong
                          ? "bg-red-500/10 border-red-500"
                          : selected
                          ? "bg-primary/10 border-primary"
                          : "border-border hover:bg-muted"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {correct && <CheckCircle className="w-3.5 h-3.5 text-green-500 shrink-0" />}
                        {wrong && <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />}
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {!submitted ? (
          <button
            onClick={() => setSubmitted(true)}
            disabled={answers.some((a) => a === null)}
            className="mt-4 px-6 py-2 rounded-md bg-primary text-primary-foreground disabled:opacity-50"
          >
            {t("m6Submit")}
          </button>
        ) : (
          <div className="mt-4 p-4 rounded-xl border border-border bg-card text-center">
            <p className="text-sm">{t("m6Score")}: {score}/{questions.length}</p>
          </div>
        )}
      </div>

      {/* Certificate */}
      {submitted && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-8 rounded-2xl border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-purple-500/5 text-center"
        >
          <Award className="w-12 h-12 mx-auto mb-4 text-primary" />
          <h2 className="mb-2">{t("m6Certificate")}</h2>
          <p className="text-sm text-muted-foreground">{t("m6CertDesc")}</p>
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10">
            <span className="text-sm">{t("m6Score")}: {score}/{questions.length}</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
