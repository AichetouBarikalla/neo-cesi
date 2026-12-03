import { useState } from 'react';
import { NeoUniversalProvider, useNeoSDK } from '../../src/sdk/react';
import type { NeoSDKConfig } from '../../src/sdk/types';

const CAMPUSMED_CONFIG: NeoSDKConfig = {
  name: 'NÉO Santé',
  lang: 'fr',
  topic: 'CampusMed — Prise de rendez-vous',
  storageNamespace: 'campusmed-react-example',
  theme: 'dark',
  colors: { primary: '#0284c7', secondary: '#0f172a', accent: '#38bdf8' },
  autoObserveDom: false,
  welcomeOnFirstVisit: false,
  pages: {
    rdv: {
      title: 'Prise de rendez-vous',
      summary: 'Sélectionnez un motif et un créneau disponible.',
      nextHint: 'Saisissez votre numéro étudiant (8 chiffres).',
      targetSelector: '#student-id',
    },
  },
  rules: [
    {
      id: 'med-student-id',
      match: { eventType: 'med:invalid-id', fieldId: 'studentId' },
      title: 'Numéro étudiant',
      hints: [
        'Votre identifiant étudiant est composé uniquement de chiffres.',
        'Il doit contenir exactement 8 chiffres (visible sur votre carte étudiante).',
      ],
      severity: 'high',
      emotion: 'erreur',
      targetSelector: '#student-id',
    },
  ],
  guidedTours: {
    default: [
      {
        id: 'med-step-1',
        title: '1/2 • Identifiant étudiant',
        message: 'Saisissez votre numéro à 8 chiffres pour vérifier votre dossier.',
        targetSelector: '#student-id',
      },
      {
        id: 'med-step-2',
        title: '2/2 • Confirmation du rendez-vous',
        message: 'Choisissez un motif puis validez votre créneau médical.',
        targetSelector: '#booking-submit',
        isFinal: true,
      },
    ],
  },
};

function CampusMedPortal() {
  const { state, emit, startTour, requestHelp, setMode } = useNeoSDK();
  const [studentId, setStudentId] = useState('');
  const [reason, setReason] = useState('bilan');
  const [confirmed, setConfirmed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[0-9]{8}$/.test(studentId)) {
      setConfirmed(false);
      emit({
        type: 'med:invalid-id',
        fieldId: 'studentId',
        fieldLabel: 'Numéro étudiant',
        targetSelector: '#student-id',
      });
      return;
    }

    setConfirmed(true);
    emit({
      type: 'task:completed',
      context: `rdv-${reason}`,
      message: 'Rendez-vous médical confirmé !',
    });
  };

  return (
    <div style={{ maxWidth: 720, margin: '40px auto', padding: 24, fontFamily: 'sans-serif' }}>
      <h1>CampusMed — Portail Santé Étudiant (React autonome)</h1>
      <p>
        Application React indépendante utilisant uniquement <code>NeoUniversalProvider</code> et{' '}
        <code>useNeoSDK()</code>. État actuel de NÉO : <strong>{state.emotion}</strong>.
      </p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <button type="button" onClick={() => startTour('default')}>
          Parcours CampusMed
        </button>
        <button type="button" onClick={() => requestHelp('rdv')}>
          Aide contextuelle
        </button>
        <button type="button" onClick={() => setMode('silencieux')}>
          Mode silencieux
        </button>
        <button type="button" onClick={() => setMode('proactif')}>
          Mode proactif
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div style={{ marginBottom: 12 }}>
          <label htmlFor="student-id">Numéro étudiant (8 chiffres)</label>
          <input
            id="student-id"
            type="text"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            placeholder="20261234"
            style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }}
          />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label htmlFor="med-reason">Motif</label>
          <select
            id="med-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }}
          >
            <option value="bilan">Bilan préventif</option>
            <option value="vaccination">Vaccination</option>
            <option value="ecoute">Soutien psychologique</option>
          </select>
        </div>

        <button id="booking-submit" type="submit">
          Confirmer le rendez-vous
        </button>
      </form>

      {confirmed && <p role="status">Rendez-vous enregistré pour le motif « {reason} ».</p>}
    </div>
  );
}

export function CampusMedApp() {
  return (
    <NeoUniversalProvider config={CAMPUSMED_CONFIG}>
      <CampusMedPortal />
    </NeoUniversalProvider>
  );
}
export default CampusMedApp;
