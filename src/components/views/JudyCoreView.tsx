import React, { useEffect, useRef, useState } from "react";
import {
  CoreState,
  ChatMessage,
  ThemeType,
  VisionScanResult,
  TalkifyStatus,
  AiEngineStatus,
  LlmProvider,
} from "../../types";
import { audioSynth } from "../../utils/audioSynth";
import { JarvisHoloCore } from "../JarvisHoloCore";

interface JudyCoreViewProps {
  coreState: CoreState;
  setCoreState: (state: CoreState) => void;
  chatStream: ChatMessage[];
  onSendMessage: (msg: string) => void;
  onClearChat: () => void;
  currentTheme: ThemeType;
  speechEnabled: boolean;
  speechRate: number;
  speechPitch: number;
  onVisionScan?: (imageBase64: string, prompt?: string) => Promise<VisionScanResult | null>;
  micStreamActive?: boolean;
  onToggleMicStream?: () => void;
  continuousVoiceMode?: boolean;
  onToggleContinuousVoice?: () => void;
  talkifyStatus?: TalkifyStatus | null;
  activeLlmProvider?: LlmProvider;
  onChangeLlmProvider?: (provider: LlmProvider) => void;
  aiStatus?: AiEngineStatus | null;
}

export const JudyCoreView: React.FC<JudyCoreViewProps> = ({
  coreState,
  setCoreState,
  chatStream,
  onSendMessage,
  onClearChat,
  currentTheme,
  speechEnabled,
  onVisionScan,
  micStreamActive = false,
  onToggleMicStream,
  continuousVoiceMode = false,
  onToggleContinuousVoice,
  talkifyStatus,
  activeLlmProvider = "openai",
  onChangeLlmProvider,
  aiStatus,
}) => {
  const spectrumCanvasRef = useRef<HTMLCanvasElement>(null);
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [speechTranscript, setSpeechTranscript] = useState("");
  const recognitionRef = useRef<any>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const [visionModalOpen, setVisionModalOpen] = useState(false);
  const [visionPromptInput, setVisionPromptInput] = useState("");
  const [isAnalyzingVision, setIsAnalyzingVision] = useState(false);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const [webcamStream, setWebcamStream] = useState<MediaStream | null>(null);

  // Auto-scroll chat
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatStream, speechTranscript]);

  // Real-time FFT Audio Spectrum Canvas
  useEffect(() => {
    const canvas = spectrumCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    const drawSpectrum = () => {
      animId = requestAnimationFrame(drawSpectrum);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const data = audioSynth.getAudioFrequencies();
      const bars = 28;
      const barWidth = (canvas.width / bars) - 2;

      for (let i = 0; i < bars; i++) {
        let val = data[i * 2] || 0;
        if (coreState === "LISTENING" && val < 40) val += 30 + Math.random() * 40;
        if (coreState === "PROCESSING") val = 50 + Math.sin(Date.now() * 0.01 + i) * 40;

        const h = (val / 255) * canvas.height;
        const x = i * (barWidth + 2);
        const y = canvas.height - h;

        if (coreState === "ALERT") ctx.fillStyle = "#ff2244";
        else if (currentTheme === "cyan") ctx.fillStyle = "#00f2ff";
        else if (currentTheme === "purple") ctx.fillStyle = "#a855f7";
        else ctx.fillStyle = "#ffb703";

        ctx.fillRect(x, y, barWidth, h);
      }
    };

    drawSpectrum();
    return () => cancelAnimationFrame(animId);
  }, [coreState, currentTheme]);

  // Speech Recognition Setup (Web Speech API)
  const startListening = () => {
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
      alert("Speech recognition is not supported in this browser. Please use Chrome/Edge.");
      return;
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new SpeechRec();
    rec.continuous = continuousVoiceMode;
    rec.interimResults = true;
    rec.lang = "en-US";

    rec.onstart = () => {
      setIsListening(true);
      setCoreState("LISTENING");
      audioSynth.playPulse();
    };

    rec.onresult = (e: any) => {
      let finalTranscript = "";
      let interimTranscript = "";
      for (let i = e.resultIndex; i < e.results.length; ++i) {
        if (e.results[i].isFinal) {
          finalTranscript += e.results[i][0].transcript;
        } else {
          interimTranscript += e.results[i][0].transcript;
        }
      }
      const combined = finalTranscript || interimTranscript;
      setSpeechTranscript(combined);

      if (finalTranscript.trim().length > 0) {
        // Check for wake word in continuous mode or direct input
        const cleaned = finalTranscript.trim();
        const hasWake = cleaned.toLowerCase().includes("judy") || cleaned.toLowerCase().includes("hey judy");
        
        if (!continuousVoiceMode || hasWake || cleaned.length > 5) {
          const stripped = cleaned.replace(/^(hey judy|judy)[,\s]*/i, "");
          onSendMessage(stripped || cleaned);
          setSpeechTranscript("");
          if (!continuousVoiceMode) {
            setIsListening(false);
          }
        }
      }
    };

    rec.onerror = () => {
      setIsListening(false);
      setCoreState("IDLE");
    };

    rec.onend = () => {
      if (continuousVoiceMode && isListening) {
        try {
          rec.start();
        } catch {
          setIsListening(false);
          setCoreState("IDLE");
        }
      } else {
        setIsListening(false);
        setCoreState("IDLE");
      }
    };

    rec.start();
    recognitionRef.current = rec;
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
    setCoreState("IDLE");
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText("");
  };

  // Quick Action Chips (Powered by Talkify Skills)
  const quickActions = [
    { label: "⚡ Talkify: Full Diagnostics", query: "Run full quantum diagnostic scan across 12,000 nodes" },
    { label: "⚡ Talkify: Garage Open", query: "Open the garage bay door" },
    { label: "⚡ Talkify: Climate 70°F", query: "Set temperature to 70 degrees" },
    { label: "⚡ Talkify: Cyberpunk Cyan", query: "Switch to cyberpunk cyan theme" },
    { label: "⚡ Talkify: Deploy Drone", query: "Deploy perimeter drone on patrol" },
    { label: "⚡ Talkify: Clean Bot Sweep", query: "Launch cyber clean bot vacuum" },
    { label: "⚡ Talkify: Tesla EV Charge", query: "Toggle Model S Plaid EV charging" },
    { label: "⚡ Talkify: Night Lockdown", query: "Execute night lockdown routine and arm perimeter" },
    { label: "⚡ Talkify: Weather Telemetry", query: "What is the weather and solar forecast" },
  ];

  // Open Vision Modal & Start Webcam
  const handleOpenVisionModal = async () => {
    setVisionModalOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      setWebcamStream(stream);
      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
        videoPreviewRef.current.play();
      }
    } catch (err) {
      console.warn("Could not access webcam for recon:", err);
    }
  };

  const handleCloseVisionModal = () => {
    if (webcamStream) {
      webcamStream.getTracks().forEach((t) => t.stop());
      setWebcamStream(null);
    }
    setVisionModalOpen(false);
    setIsAnalyzingVision(false);
  };

  const handleCaptureAndAnalyzeVision = async () => {
    setIsAnalyzingVision(true);
    audioSynth.playChime();

    try {
      let base64Image = "";
      if (videoPreviewRef.current && webcamStream) {
        const offCanvas = document.createElement("canvas");
        offCanvas.width = 640;
        offCanvas.height = 480;
        const offCtx = offCanvas.getContext("2d");
        if (offCtx) {
          offCtx.drawImage(videoPreviewRef.current, 0, 0, 640, 480);
          base64Image = offCanvas.toDataURL("image/jpeg", 0.85);
        }
      }

      if (!base64Image) {
        // Fallback simulation frame if webcam not available
        base64Image = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/";
      }

      if (onVisionScan) {
        await onVisionScan(base64Image, visionPromptInput || "Perform tactical recon scan and assess perimeter security");
      }
      handleCloseVisionModal();
    } catch (err) {
      console.error("Vision scan failed:", err);
    } finally {
      setIsAnalyzingVision(false);
    }
  };

  return (
    <div className="h-full flex flex-col lg:flex-row gap-4 relative">
      {/* LEFT / TOP: 3D Quantum Orbital Core & Spectrum Viewport */}
      <div className="flex-1 lg:w-3/5 glass-panel rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden border border-white/10 shadow-2xl">
        {/* Top Floating HUD Status Bar */}
        <div className="flex justify-between items-start z-10">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--theme-primary)] animate-pulse" />
              <span className="font-headline font-extrabold text-sm tracking-wider text-[#e2e2e8]">
                STARK J.A.R.V.I.S. HOLOTANK
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-mono text-[10px] text-[#849396]">
                14,000 SYNAPSE NODES // HARMONIC AUDIO DISCS
              </span>
              {talkifyStatus && (
                <span className="px-1.5 py-0.2 rounded bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] text-[9px] font-mono border border-[var(--theme-primary)]/30">
                  TALKIFY NLP: {talkifyStatus.registeredSkills?.length || 24} SKILLS ACTIVE
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Mic Permission / Input Stream Indicator */}
            {onToggleMicStream && (
              <button
                onClick={onToggleMicStream}
                title="Toggle Real Mic Stream Input"
                className={`px-2 py-1 rounded text-[10px] font-mono border flex items-center gap-1 transition-all cursor-pointer ${
                  micStreamActive
                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40 shadow-sm"
                    : "bg-white/5 text-[#849396] border-white/10 hover:bg-white/10"
                }`}
              >
                <span className="material-symbols-outlined text-xs">
                  {micStreamActive ? "mic" : "mic_off"}
                </span>
                {micStreamActive ? "MIC ACTIVE" : "MIC OFF"}
              </button>
            )}

            {/* Continuous Voice Wake-Word Toggle */}
            {onToggleContinuousVoice && (
              <button
                onClick={onToggleContinuousVoice}
                title="Continuous Ambient Voice Listener"
                className={`px-2 py-1 rounded text-[10px] font-mono border flex items-center gap-1 transition-all cursor-pointer ${
                  continuousVoiceMode
                    ? "bg-[var(--theme-primary)] text-[#332200] font-bold border-[var(--theme-primary)]"
                    : "bg-white/5 text-[#849396] border-white/10 hover:bg-white/10"
                }`}
              >
                <span className="material-symbols-outlined text-xs">hearing</span>
                {continuousVoiceMode ? "WAKE: ON" : "WAKE: OFF"}
              </button>
            )}

            {/* Core State Badge */}
            <div
              className={`px-2.5 py-1 rounded font-mono text-xs font-bold border tracking-wider flex items-center gap-1.5 ${
                coreState === "ALERT"
                  ? "bg-rose-500/20 text-rose-400 border-rose-500/40 animate-pulse"
                  : coreState === "PROCESSING"
                  ? "bg-purple-500/20 text-purple-300 border-purple-500/40"
                  : coreState === "LISTENING"
                  ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40"
                  : "bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] border-[var(--theme-primary)]/30"
              }`}
            >
              <span className="material-symbols-outlined text-xs">
                {coreState === "PROCESSING"
                  ? "memory"
                  : coreState === "LISTENING"
                  ? "graphic_eq"
                  : coreState === "ALERT"
                  ? "warning"
                  : "radio_button_checked"}
              </span>
              CORE: {coreState}
            </div>
          </div>
        </div>

        {/* 3D Stark J.A.R.V.I.S. Hologram Engine */}
        <div className="w-full flex-1 min-h-[300px] md:min-h-[400px] relative overflow-hidden rounded-xl bg-black/40 border border-white/5 my-2">
          <JarvisHoloCore
            coreState={coreState}
            currentTheme={currentTheme}
            micStreamActive={micStreamActive}
          />
        </div>

        {/* Bottom Floating Visualizer & Recon Quick-Trigger */}
        <div className="flex justify-between items-end z-10 pt-2 border-t border-white/5">
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <span className="font-mono text-[9px] text-[#849396]">
                NEURAL SPECTRUM
              </span>
              <canvas
                ref={spectrumCanvasRef}
                width={120}
                height={24}
                className="opacity-80 rounded"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenVisionModal}
              className="px-2.5 py-1 bg-white/5 hover:bg-[var(--theme-primary)]/20 text-[#e2e2e8] hover:text-[var(--theme-primary)] border border-white/10 rounded font-mono text-[10px] flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-xs">photo_camera</span>
              OPTICAL RECON SCAN
            </button>
            <span className="font-mono text-[10px] text-[#849396]">
              TTS: {speechEnabled ? "ACTIVE" : "MUTED"}
            </span>
          </div>
        </div>
      </div>

      {/* RIGHT / BOTTOM: Conversational HUD Terminal & Command Input */}
      <div className="flex-1 lg:w-2/5 glass-panel rounded-2xl p-4 flex flex-col justify-between border border-white/10 shadow-2xl min-h-[420px]">
        {/* Terminal Header & Provider Selector */}
        <div className="flex flex-col gap-2 pb-2 border-b border-white/10">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[var(--theme-primary)] text-sm">
                terminal
              </span>
              <span className="font-headline font-bold text-sm text-[#e2e2e8]">
                JUDY QUANTUM STREAM
              </span>
            </div>
            <button
              onClick={() => {
                audioSynth.playClick();
                onClearChat();
              }}
              className="text-[10px] font-mono text-[#849396] hover:text-white transition-colors cursor-pointer"
            >
              CLEAR BUFFER
            </button>
          </div>

          {/* Provider Selector Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-black/40 border border-white/5 overflow-x-auto text-[10px] font-mono">
            <span className="text-[#849396] text-[9px] px-1 font-bold">AI ENGINE:</span>
            <button
              onClick={() => {
                audioSynth.playClick();
                onChangeLlmProvider?.("openai");
              }}
              className={`px-2.5 py-1 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                activeLlmProvider === "openai"
                  ? "bg-emerald-500 text-black font-bold shadow-md"
                  : "text-[#849396] hover:text-white"
              }`}
            >
              <span className="material-symbols-outlined text-xs">smart_toy</span>
              CHATGPT (GPT-4o)
            </button>
            <button
              onClick={() => {
                audioSynth.playClick();
                onChangeLlmProvider?.("gemini");
              }}
              className={`px-2.5 py-1 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                activeLlmProvider === "gemini"
                  ? "bg-purple-500 text-white font-bold shadow-md"
                  : "text-[#849396] hover:text-white"
              }`}
            >
              <span className="material-symbols-outlined text-xs">auto_awesome</span>
              GEMINI FLASH
            </button>
            <button
              onClick={() => {
                audioSynth.playClick();
                onChangeLlmProvider?.("talkify");
              }}
              className={`px-2.5 py-1 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                activeLlmProvider === "talkify"
                  ? "bg-cyan-500 text-black font-bold shadow-md"
                  : "text-[#849396] hover:text-white"
              }`}
            >
              <span className="material-symbols-outlined text-xs">psychology</span>
              TALKIFY HARDWARE
            </button>
          </div>
        </div>

        {/* Chat Stream History */}
        <div className="flex-1 overflow-y-auto my-3 space-y-3 pr-1 font-mono text-xs max-h-[360px] md:max-h-[420px]">
          {chatStream.map((msg) => (
            <div
              key={msg.id}
              className={`p-3 rounded-xl border transition-all ${
                msg.sender === "user"
                  ? "bg-white/5 border-white/10 text-white ml-6"
                  : "bg-[var(--theme-primary)]/5 border-[var(--theme-primary)]/20 text-[#e2e2e8] mr-4 shadow-sm"
              }`}
            >
              <div className="flex justify-between items-center mb-1 text-[10px] text-[#849396]">
                <span className="font-bold uppercase tracking-wider flex items-center gap-1 text-[var(--theme-primary)]">
                  <span className="material-symbols-outlined text-xs">
                    {msg.sender === "user" ? "person" : "smart_toy"}
                  </span>
                  {msg.sender === "user" ? "ABHI (COMMANDER)" : "JUDY AI OS"}
                </span>
                <span>{msg.timestamp}</span>
              </div>

              {/* Model & Skill Badges */}
              {msg.sender === "judy" && (
                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                  {msg.providerUsed === "openai" || msg.modelUsed?.includes("gpt") ? (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-[9px] font-mono font-bold text-emerald-400 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[10px]">smart_toy</span>
                      OPENAI CHATGPT ({msg.modelUsed || "GPT-4o-mini"})
                    </span>
                  ) : msg.providerUsed === "gemini" || msg.modelUsed?.includes("gemini") ? (
                    <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-500/40 text-[9px] font-mono font-bold text-purple-300 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[10px]">auto_awesome</span>
                      GOOGLE GEMINI ({msg.modelUsed || "2.5-Flash"})
                    </span>
                  ) : msg.talkifyMeta?.matchedTopic && msg.talkifyMeta.matchedTopic !== "undefined" ? (
                    <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-500/40 text-[9px] font-mono font-bold text-cyan-300 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[10px]">psychology</span>
                      TALKIFY: {msg.talkifyMeta.matchedTopic.toUpperCase()}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-[var(--theme-primary)]/15 border border-[var(--theme-primary)]/40 text-[9px] font-mono font-bold text-[var(--theme-primary)] flex items-center gap-1">
                      <span className="material-symbols-outlined text-[10px]">bolt</span>
                      LOCAL QUANTUM CORE
                    </span>
                  )}

                  {msg.talkifyMeta?.skillName && (
                    <span className="px-1.5 py-0.5 rounded bg-white/5 text-[9px] text-[#849396] font-mono border border-white/5">
                      {msg.talkifyMeta.skillName}
                    </span>
                  )}
                </div>
              )}

              <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>

              {/* Multimodal Vision Analysis Card */}
              {msg.visionData && (
                <div className="mt-2.5 p-2.5 rounded-lg bg-black/50 border border-[var(--theme-primary)]/30 space-y-2">
                  <div className="flex justify-between items-center text-[10px] font-bold">
                    <span className="text-[var(--theme-primary)] flex items-center gap-1">
                      <span className="material-symbols-outlined text-xs">visibility</span>
                      OPTICAL TELEMETRY
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] ${
                        msg.visionData.threatLevel === "NOMINAL"
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-rose-500/20 text-rose-400"
                      }`}
                    >
                      THREAT: {msg.visionData.threatLevel}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#849396]">
                    {msg.visionData.detailedDescription}
                  </p>

                  {msg.visionData.detectedObjects.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.visionData.detectedObjects.map((obj, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded bg-white/10 text-[#e2e2e8] text-[9px] border border-white/10"
                        >
                          {obj.label} ({obj.confidence}%)
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Subroutine technical execution badges */}
              {msg.subroutines && msg.subroutines.length > 0 && (
                <div className="mt-2 pt-2 border-t border-white/5 space-y-1">
                  {msg.subroutines.map((sub, idx) => (
                    <div
                      key={idx}
                      className="text-[10px] text-[var(--theme-primary)]/80 flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[10px]">
                        subdirectory_arrow_right
                      </span>
                      {sub}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Live speech transcription preview while speaking */}
          {isListening && speechTranscript && (
            <div className="p-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs animate-pulse">
              <span className="text-[10px] font-bold uppercase block text-cyan-400">
                TRANSCRIPT STREAMING...
              </span>
              "{speechTranscript}"
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Quick Action Suggestion Chips */}
        <div className="mb-2">
          <div className="font-mono text-[9px] text-[#849396] mb-1">
            RAPID ACTION DISPATCH:
          </div>
          <div className="flex flex-wrap gap-1.5 overflow-x-auto pb-1 max-h-16">
            {quickActions.map((act, i) => (
              <button
                key={i}
                onClick={() => {
                  audioSynth.playClick();
                  onSendMessage(act.query);
                }}
                className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-[var(--theme-primary)]/20 text-[#849396] hover:text-[var(--theme-primary)] border border-white/5 text-[10px] font-mono transition-all whitespace-nowrap cursor-pointer"
              >
                {act.label}
              </button>
            ))}
          </div>
        </div>

        {/* Command Input Bar */}
        <form onSubmit={handleFormSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder='Speak or type a command: "Open bay door", "Set temp 70", "Scan room"...'
              className="w-full bg-black/60 border border-white/15 focus:border-[var(--theme-primary)] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-[#849396] focus:outline-none font-mono transition-colors"
            />
          </div>

          {/* Voice Input Button */}
          <button
            type="button"
            onClick={isListening ? stopListening : startListening}
            className={`px-3 py-2 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
              isListening
                ? "bg-rose-500/20 text-rose-400 border-rose-500/40 animate-pulse shadow-lg"
                : "bg-white/5 text-[#849396] border-white/10 hover:bg-[var(--theme-primary)]/20 hover:text-[var(--theme-primary)]"
            }`}
            title={isListening ? "Stop Voice Input" : "Start Voice Input"}
          >
            <span className="material-symbols-outlined text-lg">
              {isListening ? "mic_off" : "mic"}
            </span>
          </button>

          {/* Send Button */}
          <button
            type="submit"
            className="px-4 py-2 bg-[var(--theme-primary)] text-[#332200] rounded-xl font-headline font-bold text-xs flex items-center justify-center shadow-lg hover:opacity-90 transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">send</span>
          </button>
        </form>
      </div>

      {/* Optical Recon Modal */}
      {visionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-lg rounded-2xl p-5 border border-[var(--theme-primary)]/40 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[var(--theme-primary)]">
                  videocam
                </span>
                <h3 className="font-headline font-bold text-base text-[#e2e2e8]">
                  OPTICAL RECON SCAN // GEMINI 3.7 MULTIMODAL
                </h3>
              </div>
              <button
                onClick={handleCloseVisionModal}
                className="text-[#849396] hover:text-white font-mono text-sm"
              >
                ✕
              </button>
            </div>

            {/* Video Viewport / Capture Canvas */}
            <div className="w-full h-56 bg-black/90 rounded-xl overflow-hidden relative border border-white/10 flex items-center justify-center">
              <video
                ref={videoPreviewRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 pointer-events-none border border-[var(--theme-primary)]/30 rounded-xl flex items-center justify-center">
                <div className="w-32 h-32 border border-[var(--theme-primary)]/50 rounded flex items-center justify-center">
                  <span className="font-mono text-[9px] text-[var(--theme-primary)]">
                    TARGET RETICLE
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="font-mono text-[10px] text-[#849396]">
                CUSTOM VISION RECON PROMPT (OPTIONAL):
              </label>
              <input
                type="text"
                value={visionPromptInput}
                onChange={(e) => setVisionPromptInput(e.target.value)}
                placeholder="e.g. 'Identify any visitors, objects on desk, or security anomalies'..."
                className="w-full bg-black/60 border border-white/10 focus:border-[var(--theme-primary)] rounded-lg px-3 py-2 text-xs text-white font-mono"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                onClick={handleCloseVisionModal}
                className="px-3 py-1.5 rounded-lg border border-white/10 text-xs font-mono text-[#849396] hover:bg-white/5"
              >
                CANCEL
              </button>
              <button
                onClick={handleCaptureAndAnalyzeVision}
                disabled={isAnalyzingVision}
                className="px-4 py-1.5 rounded-lg bg-[var(--theme-primary)] text-[#332200] font-headline font-bold text-xs flex items-center gap-1.5 shadow-lg hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">
                  {isAnalyzingVision ? "sync" : "camera_enhance"}
                </span>
                {isAnalyzingVision ? "PROCESSING NEURAL SCAN..." : "CAPTURE & ANALYZE"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
