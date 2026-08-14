import React from "react";
import { ViewType, CoreState } from "../types";
import { audioSynth } from "../utils/audioSynth";

interface SidebarNavProps {
  activeView: ViewType;
  coreState: CoreState;
  onNavigate: (view: ViewType) => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeView,
  coreState,
  onNavigate,
}) => {
  const navItems: { id: ViewType; label: string; icon: string }[] = [
    { id: "JUDY", label: "JUDY AI CORE", icon: "adjust" },
    { id: "HOME", label: "HOME COMMAND", icon: "home" },
    { id: "DEVICES", label: "DEVICES & CAM", icon: "smart_toy" },
    { id: "GARAGE", label: "GARAGE & EV", icon: "garage" },
    { id: "AUTOMATIONS", label: "AUTOMATIONS", icon: "settings_input_component" },
    { id: "ACTIVITY", label: "ACTIVITY LOGS", icon: "history" },
    { id: "SETTINGS", label: "SETTINGS", icon: "settings" },
  ];

  const handleNavClick = (view: ViewType) => {
    audioSynth.playClick();
    onNavigate(view);
  };

  return (
    <nav className="w-64 hidden md:flex flex-col p-4 gap-2 bg-[#0c0e12]/60 backdrop-blur-3xl border-r border-white/10 shadow-2xl z-40">
      {/* System Profile Card */}
      <div className="p-3 mb-2 border border-white/10 rounded-lg bg-white/5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-[var(--theme-primary)]/10 border border-[var(--theme-primary)]/30 flex items-center justify-center text-[var(--theme-primary)] font-bold">
          <span className="material-symbols-outlined text-2xl">graphic_eq</span>
        </div>
        <div>
          <div className="font-headline font-bold text-sm text-[#e2e2e8]">
            JUDY AI CORE
          </div>
          <div className="font-mono text-[10px] text-[var(--theme-primary)]">
            STATE: {coreState}
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="flex flex-col gap-1.5 flex-grow font-mono text-xs">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-left ${
                isActive
                  ? "bg-[var(--theme-primary)]/15 text-[var(--theme-primary)] border-r-2 border-[var(--theme-primary)] font-bold"
                  : "text-[#849396] hover:text-[#e2e2e8] hover:bg-white/5"
              }`}
            >
              <span className="material-symbols-outlined text-lg">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Quick Audio Synth Test & Info */}
      <div className="pt-4 border-t border-white/10 flex justify-between items-center text-xs font-mono text-[#849396]">
        <span>AUDIO_SYNTH</span>
        <button
          onClick={() => audioSynth.playChime()}
          className="px-2 py-1 bg-white/5 hover:bg-[var(--theme-primary)]/20 hover:text-[var(--theme-primary)] rounded border border-white/10 transition-colors"
        >
          TEST SOUND
        </button>
      </div>
    </nav>
  );
};
