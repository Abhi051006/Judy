import React from "react";
import { ViewType } from "../types";
import { audioSynth } from "../utils/audioSynth";

interface MobileNavProps {
  activeView: ViewType;
  onNavigate: (view: ViewType) => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  activeView,
  onNavigate,
}) => {
  const items: { id: ViewType; label: string; icon: string }[] = [
    { id: "JUDY", label: "JUDY", icon: "adjust" },
    { id: "HOME", label: "HOME", icon: "home" },
    { id: "DEVICES", label: "DEVICES", icon: "smart_toy" },
    { id: "GARAGE", label: "GARAGE", icon: "garage" },
    { id: "AUTOMATIONS", label: "AUTO", icon: "settings_input_component" },
    { id: "ACTIVITY", label: "LOGS", icon: "history" },
    { id: "SETTINGS", label: "CONFIG", icon: "settings" },
  ];

  return (
    <div className="fixed bottom-0 left-0 w-full md:hidden bg-[#111318]/95 backdrop-blur-2xl border-t border-white/10 flex justify-around items-center h-16 z-50 px-1 font-mono text-[9px] text-[#849396]">
      {items.map((item) => {
        const isActive = activeView === item.id;
        return (
          <button
            key={item.id}
            onClick={() => {
              audioSynth.playClick();
              onNavigate(item.id);
            }}
            className={`flex flex-col items-center gap-0.5 py-1 px-1.5 transition-colors ${
              isActive
                ? "text-[var(--theme-primary)] font-bold"
                : "hover:text-[#e2e2e8]"
            }`}
          >
            <span className="material-symbols-outlined text-lg">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};
