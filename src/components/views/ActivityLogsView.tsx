import React, { useState } from "react";
import { ActivityLog } from "../../types";
import { audioSynth } from "../../utils/audioSynth";

interface ActivityLogsViewProps {
  logs: ActivityLog[];
  onClearLogs: () => void;
}

export const ActivityLogsView: React.FC<ActivityLogsViewProps> = ({
  logs,
  onClearLogs,
}) => {
  const [filterType, setFilterType] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const categories = ["ALL", "SYSTEM", "SECURITY", "GARAGE", "VOICE", "CLIMATE", "VISION", "AUTOMATION"];

  const filteredLogs = logs.filter((log) => {
    const matchesCat = filterType === "ALL" || log.type === filterType;
    const matchesSearch =
      !searchQuery ||
      log.msg.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.type.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleExportJson = () => {
    audioSynth.playClick();
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(logs, null, 2));
    const dlAnchor = document.createElement("a");
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", `judy_activity_logs_${Date.now()}.json`);
    dlAnchor.click();
  };

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end border-b border-white/10 pb-3 gap-2">
        <div>
          <h1 className="font-headline font-extrabold text-2xl text-[#e2e2e8]">
            Activity & Telemetry Logs
          </h1>
          <p className="font-mono text-xs text-[var(--theme-primary)] tracking-widest mt-0.5">
            QUANTUM SYSTEM AUDIT LOG // CHRONOLOGICAL STREAM
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportJson}
            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white font-mono text-xs rounded border border-white/10 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">download</span>
            EXPORT JSON
          </button>
          <button
            onClick={() => {
              audioSynth.playClick();
              onClearLogs();
            }}
            className="px-3 py-1.5 bg-white/5 hover:bg-rose-500/20 hover:text-rose-400 text-[#849396] font-mono text-xs rounded border border-white/10 transition-colors cursor-pointer"
          >
            CLEAR LOGS
          </button>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search event logs or messages..."
            className="w-full bg-black/60 border border-white/10 focus:border-[var(--theme-primary)] rounded-lg px-3 py-2 text-xs text-white placeholder:text-[#849396] font-mono focus:outline-none"
          />
        </div>

        {/* Category Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 font-mono text-xs">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                audioSynth.playClick();
                setFilterType(cat);
              }}
              className={`px-3 py-1.5 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                filterType === cat
                  ? "bg-[var(--theme-primary)] text-[#332200] font-bold border-[var(--theme-primary)]"
                  : "bg-white/5 text-[#849396] border-white/10 hover:bg-white/10"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Logs Table / Stream */}
      <div className="flex-1 glass-panel rounded-xl border border-white/10 overflow-hidden flex flex-col">
        <div className="p-3 bg-black/40 border-b border-white/10 grid grid-cols-12 font-mono text-[10px] text-[#849396] font-bold uppercase tracking-wider">
          <div className="col-span-2">TIMESTAMP</div>
          <div className="col-span-2">CATEGORY</div>
          <div className="col-span-1">SEVERITY</div>
          <div className="col-span-7">EVENT SUMMARY</div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-white/5 font-mono text-xs">
          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center text-[#849396]">
              NO LOG ENTRIES MATCH CURRENT FILTER CRITERIA
            </div>
          ) : (
            filteredLogs.map((log) => {
              return (
                <div
                  key={log.id}
                  className="p-3 grid grid-cols-12 items-center hover:bg-white/5 transition-colors gap-2"
                >
                  <div className="col-span-2 text-[#849396] text-[11px]">{log.time}</div>
                  <div className="col-span-2">
                    <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] text-[#e2e2e8]">
                      {log.type}
                    </span>
                  </div>
                  <div className="col-span-1">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        log.level === "ALERT"
                          ? "bg-rose-500/20 text-rose-400"
                          : log.level === "WARNING"
                          ? "bg-amber-500/20 text-amber-400"
                          : log.level === "NOTICE"
                          ? "bg-cyan-500/20 text-cyan-300"
                          : "bg-emerald-500/20 text-emerald-400"
                      }`}
                    >
                      {log.level}
                    </span>
                  </div>
                  <div className="col-span-7 text-[#e2e2e8] truncate">{log.msg}</div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
