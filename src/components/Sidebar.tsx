import React from 'react';
import {
  LayoutDashboard,
  Smartphone,
  PlusCircle,
  MonitorSmartphone,
  Receipt,
  History,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import { Language, NavView } from '../lib/types';
import { UI_TEXT } from '../lib/i18n';

interface SidebarProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
  language: Language;
  onToggleLanguage: (lang: Language) => void;
  userEmail: string;
  shopName: string;
  lockedCount: number;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onNavigate,
  language,
  onToggleLanguage,
  userEmail,
  shopName,
  lockedCount,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}) => {
  const t = UI_TEXT[language].nav;

  const items: { id: NavView; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: t.overview, icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
    {
      id: 'devices',
      label: t.devices,
      icon: <Smartphone className="w-4 h-4 shrink-0" />,
      count: lockedCount > 0 ? lockedCount : undefined,
    },
    { id: 'enroll', label: t.enroll, icon: <PlusCircle className="w-4 h-4 shrink-0" /> },
    {
      id: 'simulator',
      label: t.simulator,
      icon: <MonitorSmartphone className="w-4 h-4 shrink-0" />,
    },
    { id: 'payments', label: t.payments, icon: <Receipt className="w-4 h-4 shrink-0" /> },
    { id: 'audit', label: t.audit, icon: <History className="w-4 h-4 shrink-0" /> },
    { id: 'settings', label: t.settings, icon: <Settings className="w-4 h-4 shrink-0" /> },
  ];

  const handleSelect = (view: NavView) => {
    onNavigate(view);
    onCloseMobile();
  };

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap cursor-pointer"
        >
          LockFin
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {items.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span className="text-xs font-mono tabular-nums text-red-700 shrink-0">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 space-y-3 shrink-0">
        <div
          className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
          role="group"
          aria-label="Language switch"
        >
          <button
            type="button"
            onClick={() => onToggleLanguage('en')}
            className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              language === 'en'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onToggleLanguage('bn')}
            className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              language === 'bn'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            বাংলা
          </button>
        </div>

        <div className="pt-1">
          <p className="text-xs font-semibold text-slate-900 truncate">{shopName}</p>
          <p className="text-xs text-slate-500 truncate mt-0.5">{userEmail}</p>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>{UI_TEXT[language].signOut}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[248px] shrink-0 h-screen sticky top-0">
        {content}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[264px] max-w-[82vw] h-full z-10 shadow-xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};
