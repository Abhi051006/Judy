import React, { useState } from "react";
import { AutomationRoutine } from "../../types";
import { audioSynth } from "../../utils/audioSynth";

interface AutomationsViewProps {
  routines: AutomationRoutine[];
  onToggleRoutine: (id: string) => void;
  onTriggerRoutine: (routine: AutomationRoutine) => void;
  onCreateRoutine: (description: string) => Promise<void>;
}

export const AutomationsView: React.FC<AutomationsViewProps> = ({
  routines,
  onToggleRoutine,
  onTriggerRoutine,
  onCreateRoutine,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [routinePrompt, setRoutinePrompt] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [runningRoutineId, setRunningRoutineId] = useState<string | null>(null);
  const [runningStepIndex, setRunningStepIndex] = useState<number>(-1);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!routinePrompt.trim()) return;
    setIsCreating(true);
    try {
      await onCreateRoutine(routinePrompt.trim());
      setRoutinePrompt("");
      setModalOpen(false);
    } finally {
      setIsCreating(false);
    }
  };

  const handleRunRoutineWithAnimation = (routine: AutomationRoutine) => {
    audioSynth.playPulse();
    setRunningRoutineId(routine.id);
    setRunningStepIndex(0);

    onTriggerRoutine(routine);

    // Simulate stepping through
    const interval = setInterval(() => {
      setRunningStepIndex((prev) => {
        if (prev + 1 >= routine.steps.length) {
          clearInterval(interval);
          setTimeout(() => {
            setRunningRoutineId(null);
            setRunningStepIndex(-1);
          }, 1000);
          return prev;
        }
        audioSynth.playClick();
        return prev + 1;
      });
    }, 600);
  };

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex justify-between items-end border-b border-white/10 pb-3">
        <div>
          <h1 className="font-headline font-extrabold text-2xl text-[#e2e2e8]">
            Automations Engine
          </h1>
          <p className="font-mono text-xs text-[var(--theme-primary)] tracking-widest mt-0.5">
            SMART WORKFLOW ROUTINES // EVENT TRIGGERS // GEMINI AI SYNTHESIS
          </p>
        </div>
        <button
          onClick={() => {
            audioSynth.playClick();
            setModalOpen(true);
          }}
          className="px-3 py-1.5 bg-[var(--theme-primary)] text-[#332200] font-mono text-xs font-bold rounded flex items-center gap-1.5 hover:opacity-90 transition-all cursor-pointer shadow-lg"
        >
          <span className="material-symbols-outlined text-sm">add</span>
          CREATE WITH AI
        </button>
      </div>

      {/* Routine Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto pr-1 flex-1">
        {routines.map((routine) => {
          const isRunningThis = runningRoutineId === routine.id;

          return (
            <div
              key={routine.id}
              className={`glass-panel p-5 rounded-xl border flex flex-col justify-between transition-all ${
                isRunningThis
                  ? "border-[var(--theme-primary)] bg-[var(--theme-primary)]/10 ring-2 ring-[var(--theme-primary)]/50"
                  : "border-white/10 hover:border-[var(--theme-primary)]/40"
              }`}
            >
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-[var(--theme-primary)]/10 rounded-lg text-[var(--theme-primary)] border border-[var(--theme-primary)]/20">
                      <span className="material-symbols-outlined text-2xl">
                        {routine.icon}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-headline font-bold text-base text-[#e2e2e8]">
                        {routine.title}
                      </h3>
                      <div className="font-mono text-[10px] text-[#849396]">
                        {routine.trigger}
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={routine.enabled}
                    onChange={() => onToggleRoutine(routine.id)}
                    className="w-5 h-5 accent-[var(--theme-primary)] cursor-pointer"
                  />
                </div>

                {/* Steps List with Live Active Animation */}
                <div className="space-y-1.5 font-mono text-xs text-[#849396] bg-white/5 p-3 rounded-lg border border-white/5 my-3">
                  {routine.steps.map((step, i) => {
                    const isStepActive = isRunningThis && runningStepIndex === i;
                    const isStepDone = isRunningThis && runningStepIndex > i;

                    return (
                      <div
                        key={i}
                        className={`flex items-center gap-2 p-1 rounded transition-colors ${
                          isStepActive
                            ? "text-[var(--theme-primary)] font-bold bg-[var(--theme-primary)]/15"
                            : isStepDone
                            ? "text-emerald-400"
                            : ""
                        }`}
                      >
                        <span className="material-symbols-outlined text-xs">
                          {isStepDone
                            ? "check_circle"
                            : isStepActive
                            ? "progress_activity"
                            : "chevron_right"}
                        </span>
                        <span>{step}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={() => handleRunRoutineWithAnimation(routine)}
                disabled={isRunningThis}
                className="w-full py-2 bg-white/5 hover:bg-[var(--theme-primary)]/20 hover:text-[var(--theme-primary)] text-white font-headline font-bold text-xs rounded border border-white/10 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-sm">
                  {isRunningThis ? "sync" : "play_arrow"}
                </span>
                {isRunningThis ? "EXECUTING SUBROUTINES..." : "EXECUTE ROUTINE"}
              </button>
            </div>
          );
        })}
      </div>

      {/* Gemini AI Routine Creation Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-lg rounded-2xl p-6 border border-[var(--theme-primary)]/40 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[var(--theme-primary)]">
                  smart_toy
                </span>
                <h3 className="font-headline font-bold text-base text-[#e2e2e8]">
                  SYNTHESIZE ROUTINE // GEMINI 3.7 FLASH
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-[#849396] hover:text-white font-mono text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="font-mono text-xs text-[#849396]">
                  DESCRIBE DESIRED AUTOMATION WORKFLOW:
                </label>
                <textarea
                  rows={4}
                  value={routinePrompt}
                  onChange={(e) => setRoutinePrompt(e.target.value)}
                  placeholder="e.g. 'When I enter home after 6 PM, unlock the entry door, turn on warm lighting, calibrate living room AC to 71 degrees, and start the vacuum in the hallway'..."
                  className="w-full bg-black/60 border border-white/10 focus:border-[var(--theme-primary)] rounded-xl p-3 text-xs text-white font-mono placeholder:text-[#849396] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-white/10 text-xs font-mono text-[#849396] hover:bg-white/5"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={isCreating || !routinePrompt.trim()}
                  className="px-4 py-1.5 rounded-lg bg-[var(--theme-primary)] text-[#332200] font-headline font-bold text-xs flex items-center gap-1.5 shadow-lg hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">
                    {isCreating ? "sync" : "bolt"}
                  </span>
                  {isCreating ? "SYNTHESIZING..." : "GENERATE ROUTINE"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
