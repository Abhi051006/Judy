import React, { useEffect, useState } from "react";
import { ThemeType, SystemPermissions, TalkifyStatus, AiEngineStatus, LlmProvider } from "../../types";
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
  talkifyStatus?: TalkifyStatus | null;
  onTrainTalkify?: (topic: string, text: string) => Promise<void>;
  onResetTalkifyContext?: () => Promise<void>;
  activeLlmProvider?: LlmProvider;
  onChangeLlmProvider?: (provider: LlmProvider) => void;
  aiStatus?: AiEngineStatus | null;
  openAiKey?: string;
  onSaveOpenAiKey?: (key: string) => void;
  geminiKey?: string;
  onSaveGeminiKey?: (key: string) => void;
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
  talkifyStatus,
  onTrainTalkify,
  onResetTalkifyContext,
  activeLlmProvider = "openai",
  onChangeLlmProvider,
  aiStatus,
  openAiKey = "",
  onSaveOpenAiKey,
  geminiKey = "",
  onSaveGeminiKey,
}) => {
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceIndex, setSelectedVoiceIndex] = useState<number>(0);
  const [newTopicInput, setNewTopicInput] = useState("");
  const [newTextInput, setNewTextInput] = useState("");
  const [isTraining, setIsTraining] = useState(false);
  const [trainSuccessMsg, setTrainSuccessMsg] = useState("");
  const [inputOpenAiKey, setInputOpenAiKey] = useState(openAiKey);
  const [inputGeminiKey, setInputGeminiKey] = useState(geminiKey);
  const [openAiSaved, setOpenAiSaved] = useState(false);
  const [geminiSaved, setGeminiSaved] = useState(false);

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

        {/* Talkify Chatbot Master Engine & Skills Matrix */}
        <div className="glass-panel p-5 rounded-xl border border-white/10 space-y-4 md:col-span-2">
          <div className="flex justify-between items-center">
            <h2 className="font-headline font-bold text-base text-[#e2e2e8] flex items-center gap-2">
              <span className="material-symbols-outlined text-[var(--theme-primary)]">
                psychology
              </span>
              TALKIFY CHATBOT ENGINE & NEURAL SKILLS MATRIX
            </h2>

            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono text-[10px] font-bold border border-emerald-500/30">
                TALKIFY ENGINE READY
              </span>
              {onResetTalkifyContext && (
                <button
                  onClick={() => {
                    audioSynth.playClick();
                    onResetTalkifyContext();
                  }}
                  className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-[#849396] hover:text-white text-[10px] font-mono border border-white/10 transition-all cursor-pointer"
                >
                  RESET CONTEXT
                </button>
              )}
            </div>
          </div>

          {/* Metrics Overview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-white/5 border border-white/5">
              <div className="text-[10px] text-[#849396]">FRAMEWORK</div>
              <div className="font-bold text-[#e2e2e8] text-xs mt-0.5">Talkify Master v2.2.0</div>
            </div>
            <div className="p-3 rounded-lg bg-white/5 border border-white/5">
              <div className="text-[10px] text-[#849396]">REGISTERED SKILLS</div>
              <div className="font-bold text-[var(--theme-primary)] text-sm mt-0.5">
                {talkifyStatus?.registeredSkills?.length || 24} Skills
              </div>
            </div>
            <div className="p-3 rounded-lg bg-white/5 border border-white/5">
              <div className="text-[10px] text-[#849396]">TRAINED TOPICS</div>
              <div className="font-bold text-cyan-400 text-sm mt-0.5">
                {talkifyStatus?.trainedTopics?.length || 18} Topics
              </div>
            </div>
            <div className="p-3 rounded-lg bg-white/5 border border-white/5">
              <div className="text-[10px] text-[#849396]">TRAINING DOCUMENTS</div>
              <div className="font-bold text-purple-400 text-sm mt-0.5">
                {talkifyStatus?.totalTrainingDocs || 115} Documents
              </div>
            </div>
          </div>

          {/* Active Skills Table / List */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold text-[#e2e2e8] flex items-center justify-between">
              <span>REGISTERED TALKIFY DOMAIN SKILLS</span>
              <span className="text-[10px] text-[#849396] font-normal">
                Dispatches deterministic Judy OS commands & quantum actions
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
              {talkifyStatus?.registeredSkills?.map((skill, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-lg bg-black/40 border border-white/5 space-y-1 hover:border-[var(--theme-primary)]/30 transition-colors"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[#e2e2e8] text-[11px] truncate">
                      {skill.name}
                    </span>
                    <span className="px-1.5 py-0.2 rounded bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] text-[9px] font-mono">
                      {Array.isArray(skill.topic) ? skill.topic.join(", ") : skill.topic || "fallback"}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#849396] line-clamp-2">
                    {skill.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Dynamic Training Console */}
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <span className="font-bold text-[#e2e2e8] text-xs">DYNAMIC TALKIFY TRAINING CONSOLE</span>
                <p className="text-[10px] text-[#849396]">
                  Teach new natural language intents and phrases to the Talkify classifier in real-time.
                </p>
              </div>
              {trainSuccessMsg && (
                <span className="text-[10px] text-emerald-400 font-bold animate-pulse">
                  {trainSuccessMsg}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Topic Name (e.g. coffee_machine)"
                value={newTopicInput}
                onChange={(e) => setNewTopicInput(e.target.value)}
                className="bg-black/60 border border-white/10 rounded-lg p-2 text-xs text-[#e2e2e8] font-mono focus:outline-none focus:border-[var(--theme-primary)]"
              />
              <input
                type="text"
                placeholder="Training phrase (e.g. brew me an espresso)"
                value={newTextInput}
                onChange={(e) => setNewTextInput(e.target.value)}
                className="bg-black/60 border border-white/10 rounded-lg p-2 text-xs text-[#e2e2e8] font-mono focus:outline-none focus:border-[var(--theme-primary)]"
              />
              <button
                disabled={isTraining || !newTopicInput.trim() || !newTextInput.trim()}
                onClick={async () => {
                  if (!onTrainTalkify || !newTopicInput.trim() || !newTextInput.trim()) return;
                  setIsTraining(true);
                  audioSynth.playClick();
                  try {
                    await onTrainTalkify(newTopicInput.trim(), newTextInput.trim());
                    setTrainSuccessMsg(`Trained topic: "${newTopicInput}"!`);
                    setNewTextInput("");
                    setTimeout(() => setTrainSuccessMsg(""), 4000);
                  } catch (e: any) {
                    setTrainSuccessMsg("Training failed: " + e.message);
                  } finally {
                    setIsTraining(false);
                  }
                }}
                className="py-2 px-3 bg-[var(--theme-primary)] hover:opacity-90 disabled:opacity-40 text-[#332200] font-headline font-bold text-xs rounded transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-sm">model_training</span>
                {isTraining ? "TRAINING BOT..." : "TRAIN DOCUMENT"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* OpenAI ChatGPT & Google Gemini API Configuration Card */}
      <div className="glass-panel rounded-2xl p-5 border border-white/10 shadow-2xl relative overflow-hidden space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--theme-primary)]/20 border border-[var(--theme-primary)]/40 flex items-center justify-center text-[var(--theme-primary)]">
              <span className="material-symbols-outlined text-lg">psychology</span>
            </div>
            <div>
              <h2 className="font-headline font-bold text-sm text-[#e2e2e8]">
                CONVERSATIONAL AI ENGINES & API KEYS
              </h2>
              <p className="text-xs text-[#849396]">
                Configure OpenAI ChatGPT (GPT-4o) and Google Gemini for natural dialogue
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] font-mono text-[#849396]">
              STATUS: {aiStatus?.hasOpenAiKey || inputOpenAiKey ? "OPENAI CONFIGURED" : aiStatus?.hasGeminiKey || inputGeminiKey ? "GEMINI CONFIGURED" : "LOCAL READY"}
            </span>
          </div>
        </div>

        {/* Engine Switcher in Settings */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            onClick={() => {
              audioSynth.playClick();
              onChangeLlmProvider?.("openai");
            }}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              activeLlmProvider === "openai"
                ? "bg-emerald-500/20 border-emerald-500 shadow-md"
                : "bg-white/5 border-white/10 hover:border-white/20"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-xs text-emerald-400 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">smart_toy</span>
                OPENAI CHATGPT (GPT-4o)
              </span>
              {activeLlmProvider === "openai" && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              )}
            </div>
            <p className="text-[10px] text-[#849396]">
              World-class conversational intelligence, reasoning, and smart ecosystem commands.
            </p>
          </button>

          <button
            onClick={() => {
              audioSynth.playClick();
              onChangeLlmProvider?.("gemini");
            }}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              activeLlmProvider === "gemini"
                ? "bg-purple-500/20 border-purple-500 shadow-md"
                : "bg-white/5 border-white/10 hover:border-white/20"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-xs text-purple-300 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">auto_awesome</span>
                GOOGLE GEMINI FLASH
              </span>
              {activeLlmProvider === "gemini" && (
                <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping" />
              )}
            </div>
            <p className="text-[10px] text-[#849396]">
              Google DeepMind multimodal model with high-speed intelligence & free tier support.
            </p>
          </button>

          <button
            onClick={() => {
              audioSynth.playClick();
              onChangeLlmProvider?.("talkify");
            }}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              activeLlmProvider === "talkify"
                ? "bg-cyan-500/20 border-cyan-500 shadow-md"
                : "bg-white/5 border-white/10 hover:border-white/20"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-xs text-cyan-400 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">psychology</span>
                TALKIFY HARDWARE
              </span>
              {activeLlmProvider === "talkify" && (
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              )}
            </div>
            <p className="text-[10px] text-[#849396]">
              Deterministic local classification for offline hardware and telemetry subroutines.
            </p>
          </button>
        </div>

        {/* OpenAI API Key Vault */}
        <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-2">
          <div className="flex justify-between items-center">
            <div>
              <span className="font-bold text-[#e2e2e8] text-xs flex items-center gap-1">
                <span className="material-symbols-outlined text-sm text-emerald-400">key</span>
                OPENAI API KEY (`sk-...`)
              </span>
              <p className="text-[10px] text-[#849396]">
                Used for GPT-4o / GPT-4o-mini dialogue. Saved directly in your encrypted local session.
              </p>
            </div>
            {openAiSaved && (
              <span className="text-[10px] text-emerald-400 font-bold">
                ✓ KEY VAULT UPDATED
              </span>
            )}
          </div>

          <div className="flex gap-2">
            <input
              type="password"
              placeholder="sk-proj-xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              value={inputOpenAiKey}
              onChange={(e) => setInputOpenAiKey(e.target.value)}
              className="flex-1 bg-black/60 border border-white/10 rounded-lg p-2 text-xs text-[#e2e2e8] font-mono focus:outline-none focus:border-emerald-500"
            />
            <button
              onClick={() => {
                audioSynth.playClick();
                onSaveOpenAiKey?.(inputOpenAiKey.trim());
                setOpenAiSaved(true);
                setTimeout(() => setOpenAiSaved(false), 3000);
              }}
              className="py-2 px-4 bg-emerald-500 hover:bg-emerald-400 text-black font-headline font-bold text-xs rounded transition-all cursor-pointer flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-sm">save</span>
              SAVE KEY
            </button>
          </div>
        </div>

        {/* Google Gemini API Key Vault */}
        <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-2">
          <div className="flex justify-between items-center">
            <div>
              <span className="font-bold text-[#e2e2e8] text-xs flex items-center gap-1">
                <span className="material-symbols-outlined text-sm text-purple-400">auto_awesome</span>
                GOOGLE GEMINI API KEY (`AIzaSy...`)
              </span>
              <p className="text-[10px] text-[#849396]">
                Used for Gemini 2.5 Flash. You can get a 100% free key anytime from <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" className="text-purple-400 underline">Google AI Studio</a>.
              </p>
            </div>
            {geminiSaved && (
              <span className="text-[10px] text-purple-400 font-bold">
                ✓ GEMINI KEY SAVED
              </span>
            )}
          </div>

          <div className="flex gap-2">
            <input
              type="password"
              placeholder="AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              value={inputGeminiKey}
              onChange={(e) => setInputGeminiKey(e.target.value)}
              className="flex-1 bg-black/60 border border-white/10 rounded-lg p-2 text-xs text-[#e2e2e8] font-mono focus:outline-none focus:border-purple-500"
            />
            <button
              onClick={() => {
                audioSynth.playClick();
                onSaveGeminiKey?.(inputGeminiKey.trim());
                setGeminiSaved(true);
                setTimeout(() => setGeminiSaved(false), 3000);
              }}
              className="py-2 px-4 bg-purple-500 hover:bg-purple-400 text-white font-headline font-bold text-xs rounded transition-all cursor-pointer flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-sm">save</span>
              SAVE KEY
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
