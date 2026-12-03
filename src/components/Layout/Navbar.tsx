import { useState } from 'react';
import { Eye, Menu, Moon, SlidersHorizontal, Sparkles, Sun, X } from 'lucide-react';
import { useNeoCompanion } from '../../hooks/useNeoCompanion';
import type { AppSectionId } from '../../types/neo';

interface NavbarProps {
  onOpenSettings: () => void;
}

const NAV_ITEMS: Array<{ id: AppSectionId; label: string }> = [
  { id: 'accueil', label: 'Accueil' },
  { id: 'laboratoire', label: 'Laboratoire' },
  { id: 'personnalisation', label: 'Personnalisation' },
  { id: 'tableau-de-bord', label: 'Tableau de bord' },
  { id: 'a-propos', label: 'À propos' },
];

export function Navbar({ onOpenSettings }: NavbarProps) {
  const {
    preferences,
    activeSection,
    navigateTo,
    updatePreferences,
    showMascot,
    engineState,
  } = useNeoCompanion();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: AppSectionId) => {
    navigateTo(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 neo-glass border-b border-slate-500/15">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Identité */}
        <a
          href="#section-accueil"
          onClick={(e) => {
            e.preventDefault();
            handleNav('accueil');
          }}
          className="flex items-center gap-2.5 min-w-0 group"
        >
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-md shrink-0 transition-transform group-hover:scale-105"
            style={{
              background: `linear-gradient(135deg, ${preferences.colors.primary}, ${preferences.colors.accent})`,
            }}
            aria-hidden="true"
          >
            <Sparkles className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="font-display font-bold text-base leading-none tracking-tight truncate">
              {preferences.name}
            </div>
            <div className="text-[11px] opacity-70 truncate mt-0.5">
              Défi CESI Arras • Nuit de l’Info 2026
            </div>
          </div>
        </a>

        {/* Navigation bureau */}
        <nav aria-label="Navigation principale" className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const isCurrent = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isCurrent ? 'page' : undefined}
                className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${
                  isCurrent
                    ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/35'
                    : 'opacity-80 hover:opacity-100 hover:bg-slate-500/10'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {preferences.mode === 'desactive' && (
            <button
              type="button"
              onClick={showMascot}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-violet-600 text-white hover:bg-violet-500 transition-colors shadow-sm"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Réafficher {preferences.name}</span>
              <span className="sm:hidden">Réafficher</span>
            </button>
          )}

          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-500/12 border border-slate-500/20">
            {engineState.metrics.progressPercent} %
          </span>

          <button
            type="button"
            onClick={() =>
              updatePreferences({ theme: preferences.theme === 'dark' ? 'light' : 'dark' })
            }
            className="p-2 rounded-xl border border-slate-500/20 hover:bg-slate-500/10 transition-colors"
            aria-label={
              preferences.theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'
            }
            title={preferences.theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
          >
            {preferences.theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-violet-600" />
            )}
          </button>

          <button
            type="button"
            data-neo-target="nav-settings-btn"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-500/20 hover:bg-slate-500/10 text-xs font-semibold transition-colors"
            aria-label="Ouvrir les paramètres du compagnon"
          >
            <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
            <span className="hidden sm:inline">Paramètres</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-xl border border-slate-500/20 hover:bg-slate-500/10 transition-colors"
            aria-expanded={mobileOpen}
            aria-label="Ouvrir le menu de navigation"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      {mobileOpen && (
        <nav
          aria-label="Navigation mobile"
          className="lg:hidden border-t border-slate-500/15 px-4 py-3 flex flex-col gap-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const isCurrent = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isCurrent
                    ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-400/30'
                    : 'hover:bg-slate-500/10'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
