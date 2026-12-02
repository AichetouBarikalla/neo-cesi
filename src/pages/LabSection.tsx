import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  FlaskConical,
  HelpCircle,
  LockOpen,
  Play,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import { MISSION_STEPS, QUIZ_QUESTIONS } from '../data/neoConfig';
import { useNeoCompanion } from '../hooks/useNeoCompanion';

type LabTabId = 'formulaire' | 'quiz' | 'parcours' | 'blocage';

export function LabSection() {
  const { emit, engineState, preferences, requestHelp } = useNeoCompanion();
  const [activeTab, setActiveTab] = useState<LabTabId>('formulaire');

  // --- État Scénario 1 : Formulaire intelligent ---
  const [fullname, setFullname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [teamCode, setTeamCode] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formSubmitted, setFormSubmitted] = useState(false);

  // --- État Scénario 2 : Mini-quiz ---
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAttempt, setQuizAttempt] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [quizFinished, setQuizFinished] = useState(false);

  // --- État Scénario 3 : Parcours guidé ---
  const [missionStep, setMissionStep] = useState(0);
  const [missionSelections, setMissionSelections] = useState<Record<string, string>>({});
  const [missionDone, setMissionDone] = useState(false);

  // --- État Scénario 4 : Situation de blocage (Interrupteurs logiques) ---
  const [switches, setSwitches] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [puzzleMoves, setPuzzleMoves] = useState(0);
  const [puzzleSolved, setPuzzleSolved] = useState(false);

  const completed = engineState.metrics.completedActivities;

  // Validation unitaire d'un champ de formulaire
  const validateSingleField = (
    fieldId: 'fullname' | 'email' | 'password' | 'code',
    value: string,
  ): { errorType?: string; message?: string; selector: string; label: string } => {
    if (fieldId === 'fullname') {
      const selector = '[data-neo-target="lab-form-fullname"]';
      if (value.trim().length < 2) {
        return {
          errorType: 'too-short',
          message: 'Veuillez indiquer au moins 2 caractères pour votre nom.',
          selector,
          label: 'Nom complet',
        };
      }
      return { selector, label: 'Nom complet' };
    }

    if (fieldId === 'email') {
      const selector = '[data-neo-target="lab-form-email"]';
      if (!value.includes('@')) {
        return {
          errorType: 'missing-at',
          message: 'Votre adresse e-mail semble incomplète : symbole @ manquant.',
          selector,
          label: 'Adresse e-mail',
        };
      }
      const parts = value.split('@');
      if (!parts[1] || !parts[1].includes('.')) {
        return {
          errorType: 'missing-domain',
          message: 'Le domaine après @ semble incomplet (ex. : cesi.fr).',
          selector,
          label: 'Adresse e-mail',
        };
      }
      return { selector, label: 'Adresse e-mail' };
    }

    if (fieldId === 'password') {
      const selector = '[data-neo-target="lab-form-password"]';
      if (value.length < 8) {
        return {
          errorType: 'weak-password',
          message: 'Le mot de passe doit comporter au moins 8 caractères.',
          selector,
          label: 'Mot de passe',
        };
      }
      return { selector, label: 'Mot de passe' };
    }

    const selector = '[data-neo-target="lab-form-code"]';
    if (value.trim().toUpperCase() !== 'CESI-2026') {
      return {
        errorType: 'invalid-code',
        message: 'Le code d’équipe attendu est CESI-2026.',
        selector,
        label: 'Code d’équipe',
      };
    }
    return { selector, label: 'Code d’équipe' };
  };

  const handleFieldBlur = (fieldId: 'fullname' | 'email' | 'password' | 'code', value: string) => {
    if (!value) return;
    const res = validateSingleField(fieldId, value);
    if (res.errorType && res.message) {
      setFormErrors((prev) => ({ ...prev, [fieldId]: res.message! }));
      emit('form:error', {
        fieldId,
        fieldLabel: res.label,
        errorType: res.errorType,
        message: res.message,
        targetSelector: res.selector,
      });
    } else {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const checks: Array<['fullname' | 'email' | 'password' | 'code', string]> = [
      ['fullname', fullname],
      ['email', email],
      ['password', password],
      ['code', teamCode],
    ];

    const nextErrors: Record<string, string> = {};
    let firstError: {
      fieldId: string;
      label: string;
      errorType: string;
      message: string;
      selector: string;
    } | null = null;

    for (const [id, val] of checks) {
      const res = validateSingleField(id, val);
      if (res.errorType && res.message) {
        nextErrors[id] = res.message;
        if (!firstError) {
          firstError = {
            fieldId: id,
            label: res.label,
            errorType: res.errorType,
            message: res.message,
            selector: res.selector,
          };
        }
      }
    }

    setFormErrors(nextErrors);

    if (firstError) {
      setFormSubmitted(false);
      emit('form:error', {
        fieldId: firstError.fieldId,
        fieldLabel: firstError.label,
        errorType: firstError.errorType,
        message: firstError.message,
        targetSelector: firstError.selector,
      });
      return;
    }

    setFormSubmitted(true);
    emit('form:success', {
      formId: 'inscription-defi',
      message: 'Inscription de démonstration validée avec succès !',
    });
    emit('task:completed', {
      taskId: 'lab-form',
      title: 'Formulaire intelligent',
    });
  };

  // Gestion du Quiz
  const currentQuestion = QUIZ_QUESTIONS[quizIndex];

  const handleAnswerQuiz = (optionIndex: number) => {
    if (quizFinished) return;
    if (optionIndex === currentQuestion.correctIndex) {
      setQuizFeedback({ ok: true, text: currentQuestion.explanation });
      emit('quiz:correct', {
        questionId: currentQuestion.id,
        correctedAfterHelp: quizAttempt > 0,
      });

      if (quizIndex === QUIZ_QUESTIONS.length - 1) {
        setQuizFinished(true);
        emit('task:completed', {
          taskId: 'lab-quiz',
          title: 'Mini-quiz UX & Accessibilité',
        });
      }
    } else {
      const nextAttempt = quizAttempt + 1;
      setQuizAttempt(nextAttempt);
      const hintIdx = Math.min(2, nextAttempt - 1) as 0 | 1 | 2;
      setQuizFeedback({
        ok: false,
        text: `Pas tout à fait. Indice : ${currentQuestion.hints[hintIdx]}`,
      });
      emit('quiz:incorrect', {
        questionId: currentQuestion.id,
        attempt: nextAttempt,
        targetSelector: '[data-neo-target="lab-quiz-card"]',
      });
    }
  };

  const handleNextQuestion = () => {
    setQuizIndex((prev) => Math.min(QUIZ_QUESTIONS.length - 1, prev + 1));
    setQuizAttempt(0);
    setQuizFeedback(null);
  };

  const handleResetQuiz = () => {
    setQuizIndex(0);
    setQuizAttempt(0);
    setQuizFeedback(null);
    setQuizFinished(false);
  };

  // Gestion du Parcours guidé
  const currentMission = MISSION_STEPS[missionStep];

  const handleSelectMissionChoice = (choice: string) => {
    setMissionSelections((prev) => ({ ...prev, [currentMission.id]: choice }));
    if (missionStep < MISSION_STEPS.length - 1) {
      setMissionStep((prev) => prev + 1);
    } else {
      setMissionDone(true);
      emit('task:completed', {
        taskId: 'lab-mission',
        title: 'Parcours guidé multi-étapes',
      });
    }
  };

  // Gestion de la Zone de blocage (Puzzle à 3 verrous)
  // Cliquer sur 0 inverse 0 & 1 ; cliquer sur 1 inverse 1 & 2 ; cliquer sur 2 inverse 2.
  const handleToggleSwitch = (idx: 0 | 1 | 2) => {
    if (puzzleSolved) return;
    const next: [boolean, boolean, boolean] = [...switches] as [boolean, boolean, boolean];
    if (idx === 0) {
      next[0] = !next[0];
      next[1] = !next[1];
    } else if (idx === 1) {
      next[1] = !next[1];
      next[2] = !next[2];
    } else {
      next[2] = !next[2];
    }
    const moves = puzzleMoves + 1;
    setSwitches(next);
    setPuzzleMoves(moves);

    if (next[0] && next[1] && next[2]) {
      setPuzzleSolved(true);
      emit('task:completed', {
        taskId: 'lab-blockage',
        title: 'Résolution de blocage',
      });
    } else if (moves === 4) {
      // Si l'utilisateur semble tourner en rond au 4e essai, NÉO propose une piste contextuelle
      emit('user:idle', {
        durationMs: 8000,
        section: 'laboratoire',
        targetId: 'lab-puzzle-card',
      });
    }
  };

  const tabs: Array<{ id: LabTabId; label: string; taskId: string }> = [
    { id: 'formulaire', label: '1. Formulaire intelligent', taskId: 'lab-form' },
    { id: 'quiz', label: '2. Mini-quiz réactif', taskId: 'lab-quiz' },
    { id: 'parcours', label: '3. Parcours guidé', taskId: 'lab-mission' },
    { id: 'blocage', label: '4. Zone de blocage', taskId: 'lab-blockage' },
  ];

  return (
    <section
      id="section-laboratoire"
      aria-labelledby="lab-heading"
      className="py-16 sm:py-20 scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="mb-8">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/25 mb-3">
            <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
            Expérimentation en direct
          </span>
          <h2 id="lab-heading" className="text-3xl sm:text-4xl font-bold tracking-tight">
            Laboratoire interactif
          </h2>
          <p className="mt-2 text-sm sm:text-base opacity-80 max-w-3xl">
            Testez les réactions réelles de {preferences.name} face à vos saisies, vos erreurs
            répétées, vos hésitations et vos réussites. Complétez les 4 scénarios pour atteindre
            100 % de progression.
          </p>
        </div>

        {/* Onglets des scénarios */}
        <div
          role="tablist"
          aria-label="Scénarios du laboratoire"
          data-neo-target="lab-tabs"
          className="flex flex-wrap gap-2 mb-6"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const done = completed.includes(tab.taskId);
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                  active
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 shadow-sm'
                    : 'border-slate-500/20 hover:border-slate-400/40 opacity-85'
                }`}
              >
                {done && <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />}
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scénario 1 : Formulaire intelligent */}
        {activeTab === 'formulaire' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleFormSubmit}
              noValidate
              className="lg:col-span-7 neo-card rounded-3xl p-6 sm:p-8 space-y-5"
            >
              <div>
                <h3 className="text-xl font-bold">Inscription d’équipe au Défi National</h3>
                <p className="text-xs opacity-75 mt-1">
                  Essayez volontairement une adresse sans <code>@</code> ou un mot de passe court pour
                  observer l’escalade d’indices de {preferences.name}.
                </p>
              </div>

              <div>
                <label htmlFor="lab-fullname" className="block text-sm font-medium mb-1.5">
                  Nom complet
                </label>
                <input
                  id="lab-fullname"
                  data-neo-target="lab-form-fullname"
                  type="text"
                  value={fullname}
                  onChange={(e) => setFullname(e.target.value)}
                  onBlur={() => handleFieldBlur('fullname', fullname)}
                  placeholder="Ex. : Camille Martin"
                  aria-invalid={Boolean(formErrors.fullname)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-500/10 border border-slate-500/25 focus:border-cyan-400 outline-none text-sm"
                />
                {formErrors.fullname && (
                  <p className="mt-1.5 text-xs text-amber-400 flex items-center gap-1.5" role="alert">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {formErrors.fullname}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="lab-email" className="block text-sm font-medium mb-1.5">
                  Adresse e-mail
                </label>
                <input
                  id="lab-email"
                  data-neo-target="lab-form-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => handleFieldBlur('email', email)}
                  placeholder="Ex. : camille@cesi.fr"
                  aria-invalid={Boolean(formErrors.email)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-500/10 border border-slate-500/25 focus:border-cyan-400 outline-none text-sm"
                />
                {formErrors.email && (
                  <p className="mt-1.5 text-xs text-amber-400 flex items-center gap-1.5" role="alert">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {formErrors.email}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="lab-password" className="block text-sm font-medium mb-1.5">
                    Mot de passe (8+ car.)
                  </label>
                  <input
                    id="lab-password"
                    data-neo-target="lab-form-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onBlur={() => handleFieldBlur('password', password)}
                    placeholder="Minimum 8 caractères"
                    aria-invalid={Boolean(formErrors.password)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-500/10 border border-slate-500/25 focus:border-cyan-400 outline-none text-sm"
                  />
                  {formErrors.password && (
                    <p className="mt-1.5 text-xs text-amber-400 flex items-center gap-1.5" role="alert">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {formErrors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="lab-code" className="block text-sm font-medium mb-1.5">
                    Code d’équipe (indice : CESI-2026)
                  </label>
                  <input
                    id="lab-code"
                    data-neo-target="lab-form-code"
                    type="text"
                    value={teamCode}
                    onChange={(e) => setTeamCode(e.target.value)}
                    onBlur={() => handleFieldBlur('code', teamCode)}
                    placeholder="CESI-2026"
                    aria-invalid={Boolean(formErrors.code)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-500/10 border border-slate-500/25 focus:border-cyan-400 outline-none text-sm uppercase"
                  />
                  {formErrors.code && (
                    <p className="mt-1.5 text-xs text-amber-400 flex items-center gap-1.5" role="alert">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {formErrors.code}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-md transition-transform active:scale-95"
                  style={{
                    background: `linear-gradient(135deg, ${preferences.colors.primary}, ${preferences.colors.accent})`,
                  }}
                >
                  <Send className="w-4 h-4" />
                  Valider l’inscription
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFullname('Camille Martin');
                    setEmail('camille@cesi.fr');
                    setPassword('NeoCesi2026');
                    setTeamCode('CESI-2026');
                    setFormErrors({});
                  }}
                  className="text-xs font-medium underline underline-offset-4 opacity-75 hover:opacity-100"
                >
                  Remplir avec des données valides
                </button>
              </div>

              {formSubmitted && (
                <div
                  role="status"
                  className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-sm flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Formulaire validé ! L’activité est comptabilisée dans votre Tableau de bord.
                </div>
              )}
            </form>

            <aside className="lg:col-span-5 neo-card rounded-3xl p-6 space-y-4">
              <h4 className="font-bold text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                Ce que vous pouvez observer
              </h4>
              <ul className="space-y-2.5 text-sm opacity-85 list-disc pl-5">
                <li>
                  Saisissez <code>camille.cesi.fr</code> sans <code>@</code> et quittez le champ :
                  {preferences.name} cible l’e-mail et explique précisément le problème.
                </li>
                <li>
                  Soumettez plusieurs fois avec la même erreur : le message passe au niveau
                  d’indice supérieur avec un exemple concret.
                </li>
                <li>
                  Corrigez ensuite l’erreur et validez : le compteur « Erreurs corrigées après
                  aide » s’incrémente réellement.
                </li>
              </ul>
            </aside>
          </div>
        )}

        {/* Scénario 2 : Mini-quiz */}
        {activeTab === 'quiz' && (
          <div
            data-neo-target="lab-quiz-card"
            className="neo-card rounded-3xl p-6 sm:p-8 max-w-3xl space-y-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Question {quizIndex + 1} sur {QUIZ_QUESTIONS.length}
              </span>
              <button
                type="button"
                onClick={handleResetQuiz}
                className="inline-flex items-center gap-1.5 text-xs font-medium opacity-75 hover:opacity-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Recommencer le quiz
              </button>
            </div>

            <h3 className="text-xl font-bold">{currentQuestion.question}</h3>

            <div className="space-y-2.5">
              {currentQuestion.options.map((option, idx) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleAnswerQuiz(idx)}
                  className="w-full text-left p-4 rounded-2xl border border-slate-500/25 hover:border-cyan-400/60 hover:bg-cyan-500/8 transition-all text-sm font-medium"
                >
                  <span className="font-mono text-xs text-cyan-400 mr-2.5">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  {option}
                </button>
              ))}
            </div>

            {quizFeedback && (
              <div
                role="status"
                className={`p-4 rounded-2xl border text-sm flex items-start justify-between gap-4 ${
                  quizFeedback.ok
                    ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                    : 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                }`}
              >
                <span>{quizFeedback.text}</span>
                {quizFeedback.ok && quizIndex < QUIZ_QUESTIONS.length - 1 && (
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs shrink-0 hover:bg-emerald-400"
                  >
                    Question suivante
                  </button>
                )}
              </div>
            )}

            {quizFinished && (
              <div className="p-4 rounded-2xl bg-violet-500/15 border border-violet-400/30 text-sm font-medium">
                Quiz terminé avec succès ! Cette activité est maintenant validée dans le Tableau de bord.
              </div>
            )}
          </div>
        )}

        {/* Scénario 3 : Parcours guidé multi-étapes */}
        {activeTab === 'parcours' && (
          <div className="neo-card rounded-3xl p-6 sm:p-8 max-w-3xl space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-cyan-400" aria-hidden="true" />
                <h3 className="text-xl font-bold">Parcours de configuration guidé</h3>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-slate-500/15">
                Étape {missionStep + 1} / {MISSION_STEPS.length}
              </span>
            </div>

            {/* Barre d'étapes */}
            <div className="grid grid-cols-3 gap-2">
              {MISSION_STEPS.map((st, idx) => (
                <div
                  key={st.id}
                  className={`h-2 rounded-full transition-colors ${
                    missionDone || idx < missionStep
                      ? 'bg-emerald-400'
                      : idx === missionStep
                        ? 'bg-cyan-400'
                        : 'bg-slate-500/25'
                  }`}
                />
              ))}
            </div>

            {!missionDone ? (
              <div className="space-y-4">
                <div>
                  <h4 className="text-lg font-semibold">{currentMission.title}</h4>
                  <p className="text-sm opacity-80 mt-1">{currentMission.description}</p>
                </div>

                <div className="flex flex-wrap gap-3">
                  {currentMission.choices.map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => handleSelectMissionChoice(choice)}
                      className="px-4 py-3 rounded-xl border border-cyan-400/35 bg-cyan-500/10 hover:bg-cyan-500/20 text-sm font-semibold transition-all"
                    >
                      {choice}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    emit('quiz:incorrect', {
                      questionId: currentMission.id,
                      attempt: 1,
                      hint: currentMission.hint,
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:underline"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Demander un indice sur cette étape
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-sm">
                  <p className="font-semibold text-emerald-300 mb-2">
                    Parcours terminé ! Récapitulatif de vos choix :
                  </p>
                  <ul className="space-y-1 text-xs opacity-90">
                    {MISSION_STEPS.map((st) => (
                      <li key={st.id}>
                        • {st.title} : <strong>{missionSelections[st.id]}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMissionStep(0);
                    setMissionSelections({});
                    setMissionDone(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-500/25 text-xs font-semibold hover:bg-slate-500/10"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Relancer le parcours
                </button>
              </div>
            )}
          </div>
        )}

        {/* Scénario 4 : Situation de blocage & Bus d'événements */}
        {activeTab === 'blocage' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div
              data-neo-target="lab-puzzle-card"
              className="lg:col-span-7 neo-card rounded-3xl p-6 sm:p-8 space-y-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <LockOpen className="w-5 h-5 text-amber-400" aria-hidden="true" />
                  <h3 className="text-xl font-bold">Situation de blocage : Verrous couplés</h3>
                </div>
                <span className="text-xs font-mono opacity-75">{puzzleMoves} coup(s)</span>
              </div>

              <p className="text-sm opacity-80">
                Activez simultanément les 3 verrous ci-dessous. Attention : le verrou 1 bascule 1 et 2 ;
                le verrou 2 bascule 2 et 3 ; le verrou 3 bascule uniquement le 3. Après 4 coups infructueux
                ou une période d’inactivité, {preferences.name} vous propose discrètement une piste.
              </p>

              <div className="grid grid-cols-3 gap-3">
                {switches.map((isOn, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleToggleSwitch(idx as 0 | 1 | 2)}
                    aria-pressed={isOn}
                    className={`p-4 rounded-2xl border text-center font-semibold transition-all ${
                      isOn
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-500/30 bg-slate-500/10 opacity-85 hover:border-cyan-400/50'
                    }`}
                  >
                    <div className="text-xs opacity-75 mb-1">Verrou {idx + 1}</div>
                    <div className="text-sm">{isOn ? 'ACTIF' : 'INACTIF'}</div>
                  </button>
                ))}
              </div>

              {puzzleSolved ? (
                <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-sm text-emerald-300">
                  Verrous synchronisés en {puzzleMoves} coup(s) ! Scénario validé.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSwitches([false, false, false]);
                    setPuzzleMoves(0);
                  }}
                  className="text-xs font-medium underline underline-offset-4 opacity-75 hover:opacity-100"
                >
                  Réinitialiser les verrous
                </button>
              )}
            </div>

            <aside className="lg:col-span-5 neo-card rounded-3xl p-6 space-y-4">
              <h4 className="font-bold text-base flex items-center gap-2">
                <Play className="w-4 h-4 text-cyan-400" />
                Déclencheurs rapides pour le jury
              </h4>
              <p className="text-xs opacity-75 leading-relaxed">
                Déclenchez directement les événements normalisés du moteur contextuel pour vérifier
                immédiatement les réactions de {preferences.name} selon le mode actif.
              </p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() =>
                    emit('user:idle', {
                      durationMs: preferences.inactivityDelayMs,
                      section: 'laboratoire',
                      targetId: 'lab-puzzle-card',
                    })
                  }
                  className="w-full text-left px-3.5 py-2.5 rounded-xl border border-slate-500/25 hover:border-cyan-400/50 text-xs font-medium transition-colors"
                >
                  Simuler <code className="text-cyan-400">user:idle</code> (hésitation)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    emit('form:error', {
                      fieldId: 'email',
                      fieldLabel: 'Adresse e-mail',
                      errorType: 'missing-at',
                      targetSelector: '[data-neo-target="lab-tabs"]',
                    })
                  }
                  className="w-full text-left px-3.5 py-2.5 rounded-xl border border-slate-500/25 hover:border-amber-400/50 text-xs font-medium transition-colors"
                >
                  Simuler <code className="text-amber-400">form:error</code> (indice progressif)
                </button>
                <button
                  type="button"
                  onClick={() => requestHelp('button')}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl border border-slate-500/25 hover:border-violet-400/50 text-xs font-medium transition-colors"
                >
                  Déclencher <code className="text-violet-400">help:requested</code> (aide manuelle)
                </button>
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
