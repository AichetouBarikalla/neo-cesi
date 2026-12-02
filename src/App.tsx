import { useState } from 'react';
import { NeoProvider } from './hooks/useNeoCompanion';
import { Navbar } from './components/Layout/Navbar';
import { NeoCompanionWidget } from './components/Mascot/NeoCompanionWidget';
import { VisualGuidanceOverlay } from './components/Guidance/VisualGuidanceOverlay';
import { SettingsDrawer } from './components/Settings/SettingsDrawer';
import { HomeSection } from './pages/HomeSection';
import { LabSection } from './pages/LabSection';
import { CustomizationSection } from './pages/CustomizationSection';
import { DashboardSection } from './components/Dashboard/DashboardSection';
import { AboutSection } from './pages/AboutSection';

function AppShell() {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="min-h-screen neo-grid-bg flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-cyan-500 focus:text-slate-950 focus:font-semibold"
      >
        Aller au contenu principal
      </a>

      <Navbar onOpenSettings={() => setSettingsOpen(true)} />

      <main id="main-content" className="flex-1">
        <HomeSection />
        <LabSection />
        <CustomizationSection />
        <DashboardSection />
        <AboutSection />
      </main>

      <footer className="border-t border-slate-500/15 py-8 text-center text-xs opacity-75">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>NÉO — Compagnon d’interface intelligent • Défi CESI Arras (Nuit de l’Info 2026)</p>
          <p>Architecture 100 % frontend • Accessible WCAG 2.2 AA • Aucune donnée externe transmise</p>
        </div>
      </footer>

      <VisualGuidanceOverlay />
      <NeoCompanionWidget onOpenSettings={() => setSettingsOpen(true)} />
      <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <NeoProvider>
      <AppShell />
    </NeoProvider>
  );
}
