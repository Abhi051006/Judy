import React from "react";
import { ViewType } from "../types";

interface TopAppBarProps {
  cpuLoad: string;
  pingMs: string;
  securityArmed: boolean;
  clockTime: string;
  clockDate: string;
  onNavigate: (view: ViewType) => void;
}

export const TopAppBar: React.FC<TopAppBarProps> = ({
  cpuLoad,
  pingMs,
  securityArmed,
  clockTime,
  clockDate,
  onNavigate,
}) => {
  return (
    <header className="fixed top-0 w-full z-50 bg-[#111318]/70 backdrop-blur-2xl border-b border-white/10 flex justify-between items-center px-4 md:px-6 h-16 shadow-lg">
      <div className="flex items-center gap-3">
        <div className="w-3 h-3 rounded-full bg-[var(--theme-primary)] animate-pulse" />
        <span className="font-headline font-bold text-xl tracking-tighter text-[var(--theme-primary)]">
          JUDY AI OS
        </span>
        <div className="h-4 w-[1px] bg-white/20 mx-1 hidden sm:block" />
        <span className="font-mono text-xs text-[var(--theme-primary-dim)] tracking-widest hidden sm:block">
          QUANTUM_CORE_v3.2
        </span>
      </div>

      {/* HUD Clock & Quick Telemetry */}
      <div className="flex items-center gap-4 text-xs font-mono">
        <div className="hidden lg:flex items-center gap-4 text-[#849396]">
          <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded border border-white/5">
            <span className="material-symbols-outlined text-sm text-[var(--theme-primary)]">
              memory
            </span>
            <span>
              CPU: <span className="text-[#e2e2e8]">{cpuLoad}%</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded border border-white/5">
            <span className="material-symbols-outlined text-sm text-[var(--theme-primary)]">
              wifi
            </span>
            <span>
              LATENCY: <span className="text-[#e2e2e8]">{pingMs}ms</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded border border-white/5">
            <span className="material-symbols-outlined text-sm text-[var(--theme-primary)]">
              security
            </span>
            <span>
              SEC:{" "}
              <span
                className={`font-bold ${
                  securityArmed ? "text-emerald-400" : "text-amber-400"
                }`}
              >
                {securityArmed ? "ARMED" : "STANDBY"}
              </span>
            </span>
          </div>
        </div>

        <div className="text-right">
          <div className="text-sm font-bold text-[#e2e2e8]">{clockTime}</div>
          <div className="text-[10px] text-[#849396]">{clockDate}</div>
        </div>

        {/* User Badge */}
        <button
          onClick={() => onNavigate("SETTINGS")}
          className="flex items-center gap-2 bg-[#282a2e] px-3 py-1.5 rounded-full border border-white/10 hover:border-[var(--theme-primary)]/40 transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[var(--theme-primary)] text-base">
            account_circle
          </span>
          <span className="font-mono text-xs text-[#e2e2e8]">ABHI_USER</span>
        </button>
      </div>
    </header>
  );
};
