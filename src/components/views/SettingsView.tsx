import React, { useEffect, useState } from "react";
import { ThemeType, SystemPermissions } from "../../types";
import { audioSynth } from "../../utils/audioSynth";

interface SettingsViewProps {
  currentTheme: ThemeType;
  onSetTheme: (theme: ThemeType) => void;
  scanlinesEnabled: boolean;
  onToggleScanlines: (enabled: boolean) => void;
  speechEnabled: boolean;
  onToggleSpeech: (enabled: boolean) => void;
  speechRate: number;
  onSetSpeechRate: (rate: number) => void;
  speechPitch: number;
  onSetSpeechPitch: (pitch: number) => void;
  onTestVoice: () => void;
  soundFxEnabled: boolean;
  onToggleSoundFx: (enabled: boolean) => void;
  ambientHumEnabled: boolean;
  onToggleAmbientHum: (enabled: boolean) => void;
  permissions: SystemPermissions;
  onRequestPermission: (type: "camera" | "microphone" | "geolocation") => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  currentTheme,
  onSetTheme,
  scanlinesEnabled,
  onToggleScanlines,
  speechEnabled,
  onToggleSpeech,
  speechRate,
  onSetSpeechRate,
  speechPitch,
  onSetSpeechPitch,
  onTestVoice,
  soundFxEnabled,
  onToggleSoundFx,
  ambientHumEnabled,
  onToggleAmbientHum,
  permissions,
  onRequestPermission,
}) => {
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceIndex, setSelectedVoiceIndex] = useState<number>(0);

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const updateVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        setAvailableVoices(voices);
      };
      updateVoices();
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex justify-between items-end border-b border-white/10 pb-3">
        <div>
          <h1 className="font-headline font-extrabold text-2xl text-[#e2e2e8]">
            OS Preferences & Calibration
          </h1>
          <p className="font-mono text-xs text-[var(--theme-primary)] tracking-widest mt-0.5">
            PERMISSIONS DASHBOARD // AUDIO SYNTHESIS // THEME ACCENT
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto font-mono text-xs flex-1 pr-1">
        {/* System Permissions Status & Grants */}
        <div className="glass-panel p-5 rounded-xl border border-white/10 space-y-4">
          <h2 className="font-headline font-bold text-base text-[#e2e2e8] flex items-center gap-2">
            <span className="material-symbols-outlined text-[var(--theme-primary)]">
              security
            </span>
            SYSTEM HARDWARE PERMISSIONS
          </h2>

          <div className="space-y-3">
            {/* Microphone */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-lg text-[var(--theme-primary)]">
                  mic
                </span>
                <div>
                  <div className="font-bold text-[#e2e2e8]">MICROPHONE INPUT</div>
                  <div className="text-[10px] text-[#849396]">
                    Required for live voice commands & audio FFT reactivity
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    permissions.microphone === "granted"
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-amber-500/20 text-amber-400"
                  }`}
                >
                  {permissions.microphone.toUpperCase()}
                </span>
                {permissions.microphone !== "granted" && (
                  <button
                    onClick={() => onRequestPermission("microphone")}
                    className="px-2 py-1 rounded bg-[var(--theme-primary)] text-[#332200] font-bold text-[10px] cursor-pointer"
                  >
                    GRANT
                  </button>
                )}
              </div>
            </div>

            {/* Camera */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-lg text-[var(--theme-primary)]">
                  videocam
                </span>
                <div>
                  <div className="font-bold text-[#e2e2e8]">CAMERA RECONNAISSANCE</div>
                  <div className="text-[10px] text-[#849396]">
                    Required for live webcam surveillance & Gemini Vision scan
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    permissions.camera === "granted"
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-amber-500/20 text-amber-400"
                  }`}
                >
                  {permissions.camera.toUpperCase()}
                </span>
                {permissions.camera !== "granted" && (
                  <button
                    onClick={() => onRequestPermission("camera")}
                    className="px-2 py-1 rounded bg-[var(--theme-primary)] text-[#332200] font-bold text-[10px] cursor-pointer"
                  >
                    GRANT
                  </button>
                )}
              </div>
            </div>

            {/* Geolocation */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-lg text-[var(--theme-primary)]">
                  location_on
                </span>
                <div>
                  <div className="font-bold text-[#e2e2e8]">GPS GEOLOCATION</div>
                  <div className="text-[10px] text-[#849396]">
                    Required for real local weather forecast & solar position sync
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    permissions.geolocation === "granted"
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-amber-500/20 text-amber-400"
                  }`}
                >
                  {permissions.geolocation.toUpperCase()}
                </span>
                {permissions.geolocation !== "granted" && (
                  <button
                    onClick={() => onRequestPermission("geolocation")}
                    className="px-2 py-1 rounded bg-[var(--theme-primary)] text-[#332200] font-bold text-[10px] cursor-pointer"
                  >
                    GRANT
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Theme Accent Customization */}
        <div className="glass-panel p-5 rounded-xl border border-white/10 space-y-4">
          <h2 className="font-headline font-bold text-base text-[#e2e2e8] flex items-center gap-2">
            <span className="material-symbols-outlined text-[var(--theme-primary)]">
              palette
            </span>
            COLOR SCHEME ACCENT
          </h2>

          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => {
                audioSynth.playClick();
                onSetTheme("gold");
              }}
              className={`p-3 rounded-lg border font-bold text-center transition-all cursor-pointer ${
                currentTheme === "gold"
                  ? "border-amber-400 bg-amber-500/20 text-amber-300 ring-2 ring-amber-400/50"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
              }`}
            >
              GOLDEN AMBER
            </button>

            <button
              onClick={() => {
                audioSynth.playClick();
                onSetTheme("cyan");
              }}
              className={`p-3 rounded-lg border font-bold text-center transition-all cursor-pointer ${
                currentTheme === "cyan"
                  ? "border-cyan-400 bg-cyan-500/20 text-cyan-300 ring-2 ring-cyan-400/50"
                  : "border-cyan-500/30 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20"
              }`}
            >
              CYBER CYAN
            </button>

            <button
              onClick={() => {
                audioSynth.playClick();
                onSetTheme("purple");
              }}
              className={`p-3 rounded-lg border font-bold text-center transition-all cursor-pointer ${
                currentTheme === "purple"
                  ? "border-purple-400 bg-purple-500/20 text-purple-300 ring-2 ring-purple-400/50"
                  : "border-purple-500/30 bg-purple-500/10 text-purple-400 hover:bg-purple-500/20"
              }`}
            >
              NEON VIOLET
            </button>
          </div>

          {/* CRT Scanline Overlay Toggle */}
          <div className="pt-3 border-t border-white/10 flex justify-between items-center text-[#849396]">
            <div>
              <div className="font-bold text-[#e2e2e8]">CRT SCANLINE OVERLAY</div>
              <div className="text-[10px]">Holographic cathode-ray tube raster effect</div>
            </div>
            <input
              type="checkbox"
              checked={scanlinesEnabled}
              onChange={(e) => {
                audioSynth.playClick();
                onToggleScanlines(e.target.checked);
              }}
              className="w-5 h-5 accent-[var(--theme-primary)] cursor-pointer"
            />
          </div>
        </div>

        {/* Voice Synthesis Calibration (SpeechSynthesis API) */}
        <div className="glass-panel p-5 rounded-xl border border-white/10 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-headline font-bold text-base text-[#e2e2e8] flex items-center gap-2">
              <span className="material-symbols-outlined text-[var(--theme-primary)]">
                record_voice_over
              </span>
              JUDY VOICE ENGINE
            </h2>
            <input
              type="checkbox"
              checked={speechEnabled}
              onChange={(e) => {
                audioSynth.playClick();
                onToggleSpeech(e.target.checked);
              }}
              className="w-5 h-5 accent-[var(--theme-primary)] cursor-pointer"
            />
          </div>

          <div className="space-y-3">
            {/* Voice Dropdown */}
            {availableVoices.length > 0 && (
              <div className="space-y-1">
                <label className="text-[10px] text-[#849396]">VOICE MODEL SELECTION:</label>
                <select
                  value={selectedVoiceIndex}
                  onChange={(e) => setSelectedVoiceIndex(parseInt(e.target.value))}
                  className="w-full bg-black/60 border border-white/10 rounded-lg p-2 text-xs text-[#e2e2e8] font-mono focus:outline-none focus:border-[var(--theme-primary)]"
                >
                  {availableVoices.map((v, i) => (
                    <option key={i} value={i}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Rate & Pitch */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-[#849396]">
                  <span>PITCH</span>
                  <span>{speechPitch.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="1.8"
                  step="0.1"
                  value={speechPitch}
                  onChange={(e) => onSetSpeechPitch(parseFloat(e.target.value))}
                  className="w-full accent-[var(--theme-primary)] cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-[#849396]">
                  <span>SPEED RATE</span>
                  <span>{speechRate.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="1.8"
                  step="0.1"
                  value={speechRate}
                  onChange={(e) => onSetSpeechRate(parseFloat(e.target.value))}
                  className="w-full accent-[var(--theme-primary)] cursor-pointer"
                />
              </div>
            </div>

            <button
              onClick={() => {
                audioSynth.playChime();
                onTestVoice();
              }}
              className="w-full py-2 bg-white/5 hover:bg-[var(--theme-primary)]/20 hover:text-[var(--theme-primary)] text-white font-headline font-bold text-xs rounded border border-white/10 transition-all cursor-pointer"
            >
              TEST JUDY VOICE SYNTHESIS
            </button>
          </div>
        </div>

        {/* Audio Effects & Ambient Core Sound */}
        <div className="glass-panel p-5 rounded-xl border border-white/10 space-y-4">
          <h2 className="font-headline font-bold text-base text-[#e2e2e8] flex items-center gap-2">
            <span className="material-symbols-outlined text-[var(--theme-primary)]">
              volume_up
            </span>
            AUDIO SYNTHESIZER & AMBIENCE
          </h2>

          <div className="space-y-3">
            {/* Sound FX */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5">
              <div>
                <div className="font-bold text-[#e2e2e8]">SYSTEM SOUND EFFECTS</div>
                <div className="text-[10px] text-[#849396]">
                  Audible chimes, clicks, alerts & subroutines
                </div>
              </div>
              <input
                type="checkbox"
                checked={soundFxEnabled}
                onChange={(e) => {
                  audioSynth.playClick();
                  onToggleSoundFx(e.target.checked);
                }}
                className="w-5 h-5 accent-[var(--theme-primary)] cursor-pointer"
              />
            </div>

            {/* Ambient Hum */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5">
              <div>
                <div className="font-bold text-[#e2e2e8]">QUANTUM CORE AMBIENT HUM</div>
                <div className="text-[10px] text-[#849396]">
                  Subtle 55Hz sci-fi resonant background harmonic
                </div>
              </div>
              <input
                type="checkbox"
                checked={ambientHumEnabled}
                onChange={(e) => {
                  audioSynth.playClick();
                  onToggleAmbientHum(e.target.checked);
                }}
                className="w-5 h-5 accent-[var(--theme-primary)] cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
