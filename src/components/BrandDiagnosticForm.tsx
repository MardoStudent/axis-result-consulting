/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import { ArrowRight, ArrowLeft, Check, CheckCircle2, ShieldCheck, Sparkles, Loader2, AlertCircle } from 'lucide-react';

const CLIENT = 'Mr Boukannen Ayiti';

// Endpoint du « pont » Google Apps Script qui range les réponses dans le
// Google Sheet d'Axis. À remplir avec l'URL de déploiement (/exec).
// Tant qu'il est vide, le formulaire fonctionne en mode démo (écran de fin
// sans enregistrement).
const SHEET_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbwEIIPFemoRQPwux8RASXAJ2jtT6Dr5fYsBNGt-sqiR7tjypjamHj9r-dOUjhzQsHUZ/exec';

type QType = 'longtext' | 'multi';

interface Question {
  id: string;
  label: string;
  type: QType;
  placeholder?: string;
  options?: string[];
  optional?: boolean;
  hasOther?: boolean;
}

interface Section {
  title: string;
  questions: Question[];
}

const SECTIONS: Section[] = [
  {
    title: 'Votre entreprise',
    questions: [
      {
        id: 'q1',
        label: `Comment présenteriez-vous ${CLIENT} à une personne qui ne connaît pas encore votre entreprise ?`,
        type: 'longtext',
        placeholder: 'En quelques phrases, votre activité et ce qui vous rend unique…'
      },
      {
        id: 'q2',
        label: `Comment est née l'entreprise, et pourquoi avoir choisi le nom ${CLIENT} ?`,
        type: 'longtext',
        placeholder: "L'histoire, le déclic, le sens du nom…"
      },
      {
        id: 'q3',
        label: 'Quels sont vos principaux produits et services actuellement ?',
        type: 'longtext',
        placeholder: 'Vos grillades phares, formules, services…'
      }
    ]
  },
  {
    title: 'Vos clients et votre différence',
    questions: [
      {
        id: 'q4',
        label: "Qui sont principalement vos clients aujourd'hui ?",
        type: 'multi',
        options: [
          'Jeunes et étudiants',
          'Professionnels',
          'Familles',
          'Entreprises et organisations',
          "Organisateurs d'événements",
          'Grand public'
        ],
        hasOther: true
      },
      {
        id: 'q5',
        label: `Pourquoi vos clients choisissent-ils ${CLIENT} plutôt qu'une autre entreprise de grillades ?`,
        type: 'longtext',
        placeholder: 'Le goût, l\'accueil, la régularité, un secret maison…'
      },
      {
        id: 'q6',
        label: 'Quels sentiments souhaitez-vous que les clients associent à votre marque ?',
        type: 'multi',
        options: ['Qualité', 'Authenticité', 'Convivialité', 'Confiance', 'Plaisir', 'Modernité', 'Prestige'],
        hasOther: true
      }
    ]
  },
  {
    title: 'Votre identité actuelle',
    questions: [
      {
        id: 'q7',
        label: 'Qu\'appréciez-vous dans votre logo et votre identité actuelle, et que souhaiteriez-vous améliorer ?',
        type: 'longtext',
        placeholder: 'Ce qui fonctionne, ce qui vous gêne…'
      },
      {
        id: 'q8',
        label: 'Des marques, couleurs, styles ou univers visuels que vous aimez particulièrement, ou que vous voulez éviter ?',
        type: 'longtext',
        placeholder: 'Facultatif : exemples, inspirations, choses à bannir…',
        optional: true
      }
    ]
  },
  {
    title: 'Vos ambitions',
    questions: [
      {
        id: 'q9',
        label: 'Quels objectifs visez-vous à travers cet accompagnement ?',
        type: 'multi',
        options: [
          "Renforcer la crédibilité de l'entreprise",
          'Attirer davantage de clients',
          "Moderniser l'image de marque",
          'Mieux se différencier de la concurrence',
          "Préparer l'expansion de l'entreprise",
          'Harmoniser la communication et les supports'
        ],
        hasOther: true
      },
      {
        id: 'q10',
        label: `Où aimeriez-vous voir ${CLIENT} dans les trois à cinq prochaines années ?`,
        type: 'longtext',
        placeholder: 'Votre vision, vos rêves pour la marque…'
      }
    ]
  }
];

const TOTAL_STEPS = SECTIONS.length; // 4 sections

const slide: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir >= 0 ? 40 : -40 }),
  center: {
    opacity: 1,
    x: 0,
    transition: { x: { type: 'spring', stiffness: 320, damping: 32 }, opacity: { duration: 0.3 } }
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? -40 : 40,
    transition: { duration: 0.2, ease: 'easeIn' }
  })
};

export default function BrandDiagnosticForm() {
  // step: -1 = intro, 0..3 = sections, used with a success flag
  const [step, setStep] = useState(-1);
  const [direction, setDirection] = useState(1);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [multi, setMulti] = useState<Record<string, string[]>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const setText = (id: string, v: string) => setAnswers((a) => ({ ...a, [id]: v }));
  const toggleMulti = (id: string, opt: string) =>
    setMulti((m) => {
      const cur = m[id] || [];
      return { ...m, [id]: cur.includes(opt) ? cur.filter((o) => o !== opt) : [...cur, opt] };
    });

  const go = (next: number) => {
    setDirection(next >= step ? 1 : -1);
    setStep(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Validation douce : toutes les questions non facultatives doivent être remplies
  const sectionValid = (s: number) =>
    SECTIONS[s].questions.every((q) => {
      if (q.optional) return true;
      if (q.type === 'longtext') return (answers[q.id] || '').trim().length > 0;
      const chosen = multi[q.id] || [];
      const otherFilled = q.hasOther && (answers[`${q.id}_autre`] || '').trim().length > 0;
      return chosen.length > 0 || otherFilled;
    });

  // Construit une réponse « à plat » : une colonne par question (libellé = en-tête).
  const buildPayload = () => {
    const payload: Record<string, string> = {
      Horodatage: new Date().toLocaleString('fr-FR'),
      Client: CLIENT
    };
    SECTIONS.forEach((s) =>
      s.questions.forEach((q) => {
        if (q.type === 'longtext') {
          payload[q.label] = (answers[q.id] || '').trim();
        } else {
          const chosen = multi[q.id] || [];
          const other = (answers[`${q.id}_autre`] || '').trim();
          payload[q.label] = [...chosen, other ? `Autre : ${other}` : '']
            .filter(Boolean)
            .join(' | ');
        }
      })
    );
    return payload;
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setErrorMsg(null);

    // Mode démo tant que le tableur n'est pas branché.
    if (!SHEET_ENDPOINT) {
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);
    try {
      // `no-cors` : Apps Script ne renvoie pas d'en-têtes CORS ; on envoie en
      // « fire-and-forget », la donnée arrive bien dans le tableur.
      await fetch(SHEET_ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify(buildPayload())
      });
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(
        "Votre envoi n'a pas abouti. Vérifiez votre connexion et réessayez, ou contactez-nous à contact@axisresult.com."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Le logo ramène au site principal, dans un nouvel onglet (le client ne perd
  // pas ses réponses en cours).
  const AxisMark = () => (
    <a
      href="/"
      target="_blank"
      rel="noopener noreferrer"
      title="Découvrir Axis Result Consulting"
      className="inline-flex items-center gap-2 group cursor-pointer"
    >
      <div className="h-9 w-9 bg-brand-cyan flex items-center justify-center rounded-xl shadow-xs transition-transform group-hover:scale-105">
        <svg className="h-5 w-5 text-brand-navy" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="4" y1="20" x2="20" y2="4" />
          <polyline points="14 4 20 4 20 10" />
          <line x1="4" y1="4" x2="10" y2="10" />
        </svg>
      </div>
      <div className="flex flex-col text-left leading-none">
        <span className="font-display font-extrabold text-sm tracking-tight text-brand-navy">AXIS RESULT</span>
        <span className="font-sans font-bold text-[8px] tracking-[0.2em] text-brand-cyan-text mt-0.5">CONSULTING</span>
      </div>
    </a>
  );

  return (
    <div className="min-h-screen bg-brand-light flex flex-col items-center px-4 py-8 sm:py-14 font-sans text-brand-navy antialiased">
      <div className="w-full max-w-2xl">
        {/* En-tête de marque */}
        <div className="flex justify-center mb-6 sm:mb-8">
          <AxisMark />
        </div>

        <AnimatePresence mode="wait" custom={direction}>
          {/* ---------- ÉCRAN D'INTRODUCTION ---------- */}
          {step === -1 && !submitted && (
            <motion.div
              key="intro"
              custom={direction}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              className="bg-white rounded-[28px] border border-brand-gray/15 shadow-md p-7 sm:p-12 text-center space-y-6"
            >
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-cyan/10 text-brand-cyan-text text-2xs font-bold uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" />
                Diagnostic initial de marque
              </span>
              <div className="space-y-3">
                <h1 className="font-display font-black text-3xl sm:text-4xl text-brand-navy tracking-tight leading-tight">
                  {CLIENT}
                </h1>
                <p className="text-brand-cyan-text font-bold text-xs uppercase tracking-widest">
                  Stratégie et identité de marque
                </p>
              </div>
              <p className="text-sm sm:text-base text-brand-navy/70 leading-relaxed max-w-lg mx-auto">
                Ce questionnaire nous aide à comprendre votre entreprise, son histoire, ses ambitions
                et ses particularités, afin de concevoir une identité de marque authentique, cohérente
                et alignée sur vos objectifs.
              </p>
              <div className="flex items-center justify-center gap-5 text-2xs text-brand-navy/55 font-bold uppercase tracking-wider pt-1">
                <span>4 sections</span>
                <span className="h-1 w-1 rounded-full bg-brand-navy/20" />
                <span>≈ 10 minutes</span>
              </div>
              <motion.button
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => go(0)}
                className="w-full sm:w-auto bg-brand-navy text-white hover:bg-brand-cyan hover:text-brand-navy border border-brand-navy hover:border-brand-cyan transition-all font-bold text-xs uppercase tracking-wider px-10 py-4 rounded-2xl inline-flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-brand-navy/10"
              >
                Commencer
                <ArrowRight className="h-4 w-4" />
              </motion.button>
              <p className="flex items-center justify-center gap-1.5 text-3xs text-brand-navy/50 font-bold uppercase tracking-wider pt-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                Vos informations restent strictement confidentielles
              </p>
            </motion.div>
          )}

          {/* ---------- SECTIONS ---------- */}
          {step >= 0 && !submitted && (
            <motion.div
              key={`section-${step}`}
              custom={direction}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              className="space-y-6"
            >
              {/* Barre de progression */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-2xs font-bold uppercase tracking-wider text-brand-navy/60">
                  <span>Section {step + 1} · {SECTIONS[step].title}</span>
                  <span>{step + 1} / {TOTAL_STEPS}</span>
                </div>
                <div className="h-1.5 w-full bg-brand-navy/10 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-brand-cyan rounded-full"
                    initial={false}
                    animate={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
                    transition={{ type: 'spring', stiffness: 200, damping: 30 }}
                  />
                </div>
              </div>

              {/* Carte de section */}
              <div className="bg-white rounded-[28px] border border-brand-gray/15 shadow-md p-6 sm:p-10 space-y-8">
                {SECTIONS[step].questions.map((q, qi) => (
                  <div key={q.id} className="space-y-3 text-left">
                    <label className="block">
                      <span className="font-display font-bold text-base sm:text-lg text-brand-navy leading-snug flex gap-2">
                        <span className="text-brand-cyan-text font-mono text-sm mt-0.5">{qi + 1}.</span>
                        <span>
                          {q.label}
                          {q.optional && (
                            <span className="text-brand-navy/40 font-sans font-medium text-xs"> (facultatif)</span>
                          )}
                        </span>
                      </span>
                    </label>

                    {q.type === 'longtext' && (
                      <textarea
                        rows={3}
                        value={answers[q.id] || ''}
                        onChange={(e) => setText(q.id, e.target.value)}
                        placeholder={q.placeholder}
                        className="w-full px-4 py-3 bg-brand-light border border-brand-navy/10 rounded-2xl text-sm focus:border-brand-cyan focus:outline-none focus:ring-2 focus:ring-brand-cyan/20 transition-all resize-none leading-relaxed"
                      />
                    )}

                    {q.type === 'multi' && q.options && (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {q.options.map((opt) => {
                            const active = (multi[q.id] || []).includes(opt);
                            return (
                              <motion.button
                                key={opt}
                                type="button"
                                whileTap={{ scale: 0.98 }}
                                onClick={() => toggleMulti(q.id, opt)}
                                className={`flex items-center justify-between gap-2 text-left text-sm px-4 py-3 rounded-2xl border transition-all cursor-pointer ${
                                  active
                                    ? 'bg-brand-navy text-white border-brand-navy font-semibold shadow-sm'
                                    : 'bg-brand-light text-brand-navy/80 border-brand-navy/10 hover:border-brand-cyan'
                                }`}
                              >
                                <span>{opt}</span>
                                {active && <Check className="h-4 w-4 text-brand-cyan flex-shrink-0" />}
                              </motion.button>
                            );
                          })}
                        </div>
                        {q.hasOther && (
                          <input
                            type="text"
                            value={answers[`${q.id}_autre`] || ''}
                            onChange={(e) => setText(`${q.id}_autre`, e.target.value)}
                            placeholder="Autre : précisez…"
                            className="w-full px-4 py-3 bg-brand-light border border-brand-navy/10 rounded-2xl text-sm focus:border-brand-cyan focus:outline-none focus:ring-2 focus:ring-brand-cyan/20 transition-all"
                          />
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Navigation */}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => go(step - 1)}
                  className="inline-flex items-center gap-1.5 text-brand-navy/60 hover:text-brand-navy text-xs font-bold uppercase tracking-wider px-4 py-3 rounded-xl hover:bg-brand-navy/5 transition-all cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Précédent
                </button>

                {step < TOTAL_STEPS - 1 ? (
                  <motion.button
                    type="button"
                    whileHover={sectionValid(step) ? { scale: 1.03, y: -2 } : undefined}
                    whileTap={sectionValid(step) ? { scale: 0.97 } : undefined}
                    disabled={!sectionValid(step)}
                    onClick={() => go(step + 1)}
                    className="inline-flex items-center gap-2 bg-brand-navy text-white hover:bg-brand-cyan hover:text-brand-navy border border-brand-navy hover:border-brand-cyan transition-all font-bold text-xs uppercase tracking-wider px-8 py-4 rounded-2xl cursor-pointer shadow-md shadow-brand-navy/10 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-brand-navy disabled:hover:text-white"
                  >
                    Continuer
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                ) : (
                  <motion.button
                    type="button"
                    whileHover={sectionValid(step) && !submitting ? { scale: 1.03, y: -2 } : undefined}
                    whileTap={sectionValid(step) && !submitting ? { scale: 0.97 } : undefined}
                    disabled={!sectionValid(step) || submitting}
                    onClick={handleSubmit}
                    className="inline-flex items-center gap-2 bg-brand-green text-white hover:brightness-110 border border-brand-green transition-all font-bold text-xs uppercase tracking-wider px-8 py-4 rounded-2xl cursor-pointer shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Envoi…
                      </>
                    ) : (
                      <>
                        Envoyer mes réponses
                        <CheckCircle2 className="h-4 w-4" />
                      </>
                    )}
                  </motion.button>
                )}
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3.5 bg-red-500/5 border border-red-500/20 rounded-2xl text-xs text-red-600 font-semibold"
                >
                  <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </motion.div>
          )}

          {/* ---------- ÉCRAN DE FIN ---------- */}
          {submitted && (
            <motion.div
              key="success"
              variants={slide}
              custom={1}
              initial="enter"
              animate="center"
              exit="exit"
              className="bg-white rounded-[28px] border border-brand-gray/15 shadow-md p-8 sm:p-14 text-center space-y-6"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
                className="h-16 w-16 bg-brand-green/10 text-brand-green-text rounded-full flex items-center justify-center mx-auto"
              >
                <CheckCircle2 className="h-8 w-8" />
              </motion.div>
              <h2 className="font-display font-black text-2xl sm:text-3xl text-brand-navy tracking-tight">
                Merci pour votre collaboration
              </h2>
              <p className="text-sm sm:text-base text-brand-navy/70 leading-relaxed max-w-md mx-auto">
                Notre équipe analyse vos réponses afin de préparer une séance d'échange stratégique
                et de définir les orientations les plus pertinentes pour votre marque.
                Nous revenons vers vous sous 24 à 48 heures.
              </p>
              <div className="pt-2">
                <AxisMark />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pied discret + porte vers le site principal */}
        <div className="text-center mt-8 space-y-3">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-3xs font-bold uppercase tracking-wider text-brand-cyan-text hover:text-brand-navy transition-colors"
          >
            Découvrir Axis Result Consulting
            <ArrowRight className="h-3 w-3" />
          </a>
          <p className="text-3xs text-brand-navy/40 font-mono">
            Axis Result Consulting · Diagnostic de marque · Confidentiel
          </p>
        </div>
      </div>
    </div>
  );
}
