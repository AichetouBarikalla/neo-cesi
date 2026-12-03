import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  FlaskConical,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { GUIDED_TOUR_STEPS, QUIZ_QUESTIONS } from '../data/neoConfig';
import { useNeoCompanion } from '../hooks/useNeoCompanion';

type LabTabId = 'formulaire' | 'quiz' | 'parcours';

export function LabSection() {
  const {
    emit,
    engineState,
    preferences,
    startTour,
    nextTourStep,
    prevTourStep,
    goToTourStep,
    quitTour,
  } = useNeoCompanion();
  const [activeTab, setActiveTab] = useState<LabTabId>('formulaire');

  // --- État Scénario 1 : Formulaire intelligent ---
  const [fullname, setFullname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formSubmitted, setFormSubmitted] = useState(false);

  // --- État Scénario 2 : Mini-quiz ---
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAttempt, setQuizAttempt] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [quizFinished, setQuizFinished] = useState(false);

  const completed = engineState.metrics.completedActivities;

  // Validation unitaire d'un champ de formulaire
  const validateSingleField = (
    fieldId: 'fullname' | 'email' | 'password' | 'confirmPassword',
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
      const hasMinLength = value.length >= 8;
      const hasSpecialChar = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(value);

      if (!hasMinLength && !hasSpecialChar) {
        return {
          errorType: 'password-length-and-special',
          message:
            'Le mot de passe doit contenir au moins 8 caractères et un caractère spécial (@, #, !, $, % ou &).',
          selector,
          label: 'Mot de passe',
        };
      }
      if (!hasMinLength) {
        return {
          errorType: 'password-too-short',
          message: 'Le mot de passe doit contenir au moins 8 caractères.',
          selector,
          label: 'Mot de passe',
        };
      }
      if (!hasSpecialChar) {
        return {
          errorType: 'password-missing-special',
          message:
            'Le mot de passe doit contenir au moins un caractère spécial (@, #, !, $, % ou &).',
          selector,
          label: 'Mot de passe',
        };
      }
      return { selector, label: 'Mot de passe' };
    }

    const selector = '[data-neo-target="lab-form-confirm-password"]';
    if (!value) {
      return {
        errorType: 'empty-confirm',
        message: 'Veuillez confirmer votre mot de passe.',
        selector,
        label: 'Confirmer le mot de passe',
      };
    }
    if (value !== password) {
      return {
        errorType: 'password-mismatch',
        message: 'Les deux mots de passe ne sont pas identiques.',
        selector,
        label: 'Confirmer le mot de passe',
      };
    }
    return { selector, label: 'Confirmer le mot de passe' };
  };

  const clearFieldError = (fieldId: string) => {
    if (!formErrors[fieldId]) return;
    setFormErrors((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  };

  const handleFieldBlur = (
    fieldId: 'fullname' | 'email' | 'password' | 'confirmPassword',
    value: string,
  ) => {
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
    const checks: Array<['fullname' | 'email' | 'password' | 'confirmPassword', string]> = [
      ['fullname', fullname],
      ['email', email],
      ['password', password],
      ['confirmPassword', confirmPassword],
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

  const tabs: Array<{ id: LabTabId; label: string; taskId: string }> = [
    { id: 'formulaire', label: '1. Formulaire intelligent', taskId: 'lab-form' },
    { id: 'quiz', label: '2. Mini-quiz réactif', taskId: 'lab-quiz' },
    { id: 'parcours', label: '3. Visite guidée', taskId: 'lab-mission' },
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
            répétées, vos hésitations et vos réussites. Complétez les 3 scénarios pour atteindre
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
                  onChange={(e) => {
                    setFullname(e.target.value);
                    clearFieldError('fullname');
                  }}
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
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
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
                  <div className="relative">
                    <input
                      id="lab-password"
                      data-neo-target="lab-form-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        clearFieldError('password');
                        clearFieldError('confirmPassword');
                      }}
                      onBlur={() => handleFieldBlur('password', password)}
                      placeholder="Minimum 8 caractères"
                      aria-invalid={Boolean(formErrors.password)}
                      className="w-full px-4 py-2.5 pr-11 rounded-xl bg-slate-500/10 border border-slate-500/25 focus:border-cyan-400 outline-none text-sm"
                    />
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-pressed={showPassword}
                      aria-label={
                        showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                      }
                      title={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                      className="absolute inset-y-0 right-0 z-30 flex items-center px-3 rounded-r-xl cursor-pointer pointer-events-auto opacity-75 hover:opacity-100 hover:text-cyan-400 transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {formErrors.password && (
                    <p className="mt-1.5 text-xs text-amber-400 flex items-center gap-1.5" role="alert">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {formErrors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="lab-confirm-password" className="block text-sm font-medium mb-1.5">
                    Confirmer le mot de passe
                  </label>
                  <div className="relative">
                    <input
                      id="lab-confirm-password"
                      data-neo-target="lab-form-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        clearFieldError('confirmPassword');
                      }}
                      onBlur={() => handleFieldBlur('confirmPassword', confirmPassword)}
                      placeholder="Répétez le mot de passe"
                      aria-invalid={Boolean(formErrors.confirmPassword)}
                      className="w-full px-4 py-2.5 pr-11 rounded-xl bg-slate-500/10 border border-slate-500/25 focus:border-cyan-400 outline-none text-sm"
                    />
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-pressed={showConfirmPassword}
                      aria-label={
                        showConfirmPassword
                          ? 'Masquer la confirmation du mot de passe'
                          : 'Afficher la confirmation du mot de passe'
                      }
                      title={
                        showConfirmPassword
                          ? 'Masquer la confirmation du mot de passe'
                          : 'Afficher la confirmation du mot de passe'
                      }
                      className="absolute inset-y-0 right-0 z-30 flex items-center px-3 rounded-r-xl cursor-pointer pointer-events-auto opacity-75 hover:opacity-100 hover:text-cyan-400 transition-colors"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {formErrors.confirmPassword && (
                    <p className="mt-1.5 text-xs text-amber-400 flex items-center gap-1.5" role="alert">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {formErrors.confirmPassword}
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
                    setPassword('Neo@Cesi2026');
                    setConfirmPassword('Neo@Cesi2026');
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

        {/* Scénario 3 : Visite guidée interactive du site */}
        {activeTab === 'parcours' && (
          <div className="neo-card rounded-3xl p-6 sm:p-8 max-w-3xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-cyan-400" aria-hidden="true" />
                <h3 className="text-xl font-bold">Visite guidée interactive du site</h3>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-slate-500/15">
                {engineState.tourActive
                  ? `Étape ${engineState.tourStepIndex + 1} / ${GUIDED_TOUR_STEPS.length}`
                  : completed.includes('lab-mission')
                    ? `Terminée (${GUIDED_TOUR_STEPS.length} / ${GUIDED_TOUR_STEPS.length})`
                    : `${GUIDED_TOUR_STEPS.length} étapes`}
              </span>
            </div>

            <p className="text-sm opacity-80 leading-relaxed">
              Laissez {preferences.name} vous accompagner à travers les vraies sections du site
              (Accueil, Laboratoire, Personnalisation, Tableau de bord et Paramètres) avec mise en
              évidence lumineuse, flèche directionnelle et navigation libre.
            </p>

            {/* Barre de progression des 6 étapes */}
            <div className="grid grid-cols-6 gap-2" aria-hidden="true">
              {GUIDED_TOUR_STEPS.map((st, idx) => {
                const isDone =
                  completed.includes('lab-mission') ||
                  (engineState.tourActive && idx < engineState.tourStepIndex);
                const isCurrent = engineState.tourActive && idx === engineState.tourStepIndex;
                return (
                  <div
                    key={st.id}
                    className={`h-2 rounded-full transition-colors ${
                      isDone ? 'bg-emerald-400' : isCurrent ? 'bg-cyan-400' : 'bg-slate-500/25'
                    }`}
                  />
                );
              })}
            </div>

            {/* Étapes cliquables pour démarrer ou rejoindre directement une étape */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {GUIDED_TOUR_STEPS.map((st, idx) => {
                const isCurrent = engineState.tourActive && engineState.tourStepIndex === idx;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => goToTourStep(idx)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                      isCurrent
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 shadow-sm'
                        : 'border-slate-500/20 hover:border-cyan-400/50 hover:bg-slate-500/10'
                    }`}
                  >
                    <div className="text-[11px] font-mono opacity-75">
                      Étape {idx + 1} / {GUIDED_TOUR_STEPS.length}
                    </div>
                    <div className="text-sm font-semibold mt-0.5">{st.label}</div>
                  </button>
                );
              })}
            </div>

            {/* Contrôles de la visite */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={startTour}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-md transition-transform active:scale-95 cursor-pointer"
                  style={{
                    background: `linear-gradient(135deg, ${preferences.colors.primary}, ${preferences.colors.accent})`,
                  }}
                >
                  {engineState.tourActive || completed.includes('lab-mission') ? (
                    <>
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      Relancer la visite
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" aria-hidden="true" />
                      Démarrer la visite guidée
                    </>
                  )}
                </button>

                {engineState.tourActive && (
                  <>
                    <button
                      type="button"
                      onClick={prevTourStep}
                      disabled={engineState.tourStepIndex === 0}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-500/25 text-xs font-semibold hover:bg-slate-500/10 disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      Précédent
                    </button>
                    <button
                      type="button"
                      onClick={nextTourStep}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-cyan-400/40 bg-cyan-500/12 text-xs font-semibold hover:bg-cyan-500/20 cursor-pointer"
                    >
                      {engineState.tourStepIndex < GUIDED_TOUR_STEPS.length - 1
                        ? 'Suivant'
                        : 'Terminer'}
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>

              {engineState.tourActive && (
                <button
                  type="button"
                  onClick={quitTour}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-500/25 text-xs font-medium opacity-80 hover:opacity-100 hover:bg-slate-500/10 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  Quitter la visite
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
