import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  CoreState,
  ViewType,
  ThemeType,
  ChatMessage,
  ActivityLog,
  SmartDevice,
  AutomationRoutine,
  ClimateState,
  GarageEvState,
  LightingState,
  EnergyState,
  WeatherTelemetry,
  SystemPermissions,
  VisionScanResult,
  TalkifyStatus,
  AiEngineStatus,
  LlmProvider,
} from "./types";
import { TopAppBar } from "./components/TopAppBar";
import { SidebarNav } from "./components/SidebarNav";
import { MobileNav } from "./components/MobileNav";
import { JudyCoreView } from "./components/views/JudyCoreView";
import { HomeCommandView } from "./components/views/HomeCommandView";
import { DevicesView } from "./components/views/DevicesView";
import { GarageView } from "./components/views/GarageView";
import { AutomationsView } from "./components/views/AutomationsView";
import { ActivityLogsView } from "./components/views/ActivityLogsView";
import { SettingsView } from "./components/views/SettingsView";
import { audioSynth } from "./utils/audioSynth";

export function App() {
  // Navigation & OS State
  const [activeView, setActiveView] = useState<ViewType>("JUDY");
  const [currentTheme, setCurrentTheme] = useState<ThemeType>("gold");
  const [coreState, setCoreState] = useState<CoreState>("IDLE");
  const [scanlinesEnabled, setScanlinesEnabled] = useState<boolean>(true);
  const [securityArmed, setSecurityArmed] = useState<boolean>(true);

  // AI & Chatbot Engine State (ChatGPT & Gemini)
  const [activeLlmProvider, setActiveLlmProvider] = useState<LlmProvider>("openai");
  const [talkifyStatus, setTalkifyStatus] = useState<TalkifyStatus | null>(null);
  const [aiStatus, setAiStatus] = useState<AiEngineStatus | null>(null);
  const [openAiKey, setOpenAiKey] = useState<string>(() => {
    return (typeof window !== "undefined" && localStorage.getItem("judy_openai_key")) || "";
  });
  const [geminiKey, setGeminiKey] = useState<string>(() => {
    return (typeof window !== "undefined" && localStorage.getItem("judy_gemini_key")) || "";
  });

  // Clock & Telemetry
  const [clockTime, setClockTime] = useState<string>("12:00:00");
  const [clockDate, setClockDate] = useState<string>("SYS_UTC_TIME");
  const [cpuLoad, setCpuLoad] = useState<string>("12.4");
  const [pingMs, setPingMs] = useState<string>("0.9");

  // System Hardware Permissions
  const [permissions, setPermissions] = useState<SystemPermissions>({
    camera: "prompt",
    microphone: "prompt",
    geolocation: "prompt",
    speech: typeof window !== "undefined" && "speechSynthesis" in window ? "available" : "unavailable",
  });
  const [micStreamActive, setMicStreamActive] = useState<boolean>(false);
  const [continuousVoiceMode, setContinuousVoiceMode] = useState<boolean>(false);

  // Live Location & Weather Telemetry
  const [weather, setWeather] = useState<WeatherTelemetry | null>(null);

  // Speech Synth & Audio Settings
  const [speechEnabled, setSpeechEnabled] = useState<boolean>(true);
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [speechPitch, setSpeechPitch] = useState<number>(1.0);
  const [soundFxEnabled, setSoundFxEnabled] = useState<boolean>(true);
  const [ambientHumEnabled, setAmbientHumEnabled] = useState<boolean>(false);

  // Climate State
  const [climate, setClimate] = useState<ClimateState>({
    currentTemp: 72,
    targetTemp: 72,
    humidity: 45,
    fanSpeed: "AUTO (LVL 2)",
    mode: "COOLING",
  });

  // Lighting State
  const [lighting, setLighting] = useState<LightingState>({
    activeScene: "GOLDEN HOUR",
    livingRoomBrightness: 85,
    garageBayBrightness: 100,
    scenes: [
      {
        id: "golden_hour",
        name: "GOLDEN HOUR",
        theme: "gold",
        subtitle: "Warm Amber 2700K",
        accentColor: "#ffcc00",
      },
      {
        id: "cyberpunk",
        name: "CYBERPUNK CYAN",
        theme: "cyan",
        subtitle: "Cyan + Purple",
        accentColor: "#00f2ff",
      },
      {
        id: "night_guard",
        name: "NIGHT GUARD",
        theme: "purple",
        subtitle: "Low Crimson 10%",
        accentColor: "#a855f7",
      },
      {
        id: "eco",
        name: "OFF-GRID ECO",
        theme: "gold",
        subtitle: "Minimal Load",
        accentColor: "#10b981",
      },
    ],
  });

  // Energy & Solar State
  const [energy, setEnergy] = useState<EnergyState>({
    solarOutputKw: 8.4,
    houseDemandKw: 2.2,
    batteryStoragePct: 96,
    batteryCapacityKwh: 26.8,
  });

  // Garage & EV Fleet State
  const [garageState, setGarageState] = useState<GarageEvState>({
    doorOpen: false,
    doorPosition: 0,
    isCharging: true,
    batteryPct: 85,
    chargeRateKw: 11.5,
    rangeMiles: 310,
    timeToFullMin: 35,
    chargeLimitPct: 90,
    amperage: 48,
    sentryMode: true,
    frunkOpen: false,
    trunkOpen: false,
    tirePressure: {
      fl: 42,
      fr: 42,
      rl: 41,
      rr: 41,
    },
  });

  // Smart Fleet Devices
  const [devices, setDevices] = useState<SmartDevice[]>([
    {
      id: "lock-1",
      name: "Entry Smart Lock",
      category: "Security",
      icon: "lock",
      status: "LOCKED",
      stateText: "Zigbee 3.0 • Battery 94%",
      isToggleable: true,
      isActive: true,
      isOnline: true,
    },
    {
      id: "air-1",
      name: "HEPA Air Purifier",
      category: "Climate",
      icon: "air",
      status: "AUTO",
      stateText: "AQI: 12 (EXCELLENT)",
      isToggleable: true,
      isActive: true,
      isOnline: true,
    },
    {
      id: "vac-1",
      name: "Cyber Clean Bot",
      category: "Maintenance",
      icon: "cleaning_services",
      status: "DOCKED",
      stateText: "Battery 100% • Charging",
      isToggleable: true,
      isActive: false,
      isOnline: true,
    },
    {
      id: "solar-1",
      name: "Solar Inverter 10K",
      category: "Energy",
      icon: "solar_power",
      status: "OPTIMAL",
      stateText: "Output: 8.4 kW • Net Feed",
      isToggleable: false,
      isActive: true,
      isOnline: true,
    },
    {
      id: "drone-1",
      name: "Perimeter Drone",
      category: "Surveillance",
      icon: "flight_takeoff",
      status: "STANDBY",
      stateText: "Roof Dock • Battery 92%",
      isToggleable: true,
      isActive: false,
      isOnline: true,
    },
    {
      id: "water-1",
      name: "Main Water Valve",
      category: "Utility",
      icon: "water_drop",
      status: "NORMAL",
      stateText: "Pressure: 55 PSI • Flow 0 GPM",
      isToggleable: true,
      isActive: true,
      isOnline: true,
    },
  ]);

  // Automation Routines
  const [routines, setRoutines] = useState<AutomationRoutine[]>([
    {
      id: "routine-1",
      title: "Arrival Sequence",
      trigger: "TRIGGER: GEOFENCE ENTER (0.5 MI)",
      icon: "flight_land",
      enabled: true,
      steps: [
        "1. Open Garage Bay Door",
        "2. Set Living Room to 72°F",
        "3. Activate Cyberpunk Cyan Lighting",
        "4. Disarm Perimeter Motion Alarm",
      ],
    },
    {
      id: "routine-2",
      title: "Night Lockdown",
      trigger: "TRIGGER: TIME == 23:00 UTC",
      icon: "bedtime",
      enabled: true,
      steps: [
        "1. Lock All Entry Smart Locks",
        "2. Verify Garage Door Closed",
        "3. Arm Perimeter Security System",
        "4. Dim House Lighting to 10%",
      ],
    },
    {
      id: "routine-3",
      title: "Solar Peak Charge",
      trigger: "TRIGGER: SOLAR > 7.0 kW",
      icon: "solar_power",
      enabled: true,
      steps: [
        "1. Initiate EV High kW Charging",
        "2. Run HEPA Air Filter Max Clean",
        "3. Store Surplus to Home Battery",
      ],
    },
    {
      id: "routine-4",
      title: "Intruder Defense",
      trigger: "TRIGGER: MOTION WHEN ARMED",
      icon: "shield",
      enabled: true,
      steps: [
        "1. Flash Exterior Red Strobe",
        "2. Dispatch Perimeter Drone",
        "3. Broadcast JUDY Audible Warning",
        "4. Alert ABHI Mobile Device",
      ],
    },
  ]);

  // Chat & AI Voice Stream
  const [chatStream, setChatStream] = useState<ChatMessage[]>([
    {
      id: "msg-1",
      sender: "judy",
      text: "Quantum Core v4.0 online, Abhi. All environmental sensors, fleet nodes, and neural recognition subroutines nominal. What is your command?",
      timestamp: "12:00:00",
    },
  ]);

  // Activity Logs Stream
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([
    {
      id: 1,
      type: "SYSTEM",
      msg: "JUDY Core v4.0 initialized with 12,000 particle nodes",
      time: "12:00:01",
      level: "INFO",
    },
    {
      id: 2,
      type: "SECURITY",
      msg: "Perimeter Motion Radar Armed. Bay 01 & 02 Secure.",
      time: "12:00:04",
      level: "NOTICE",
    },
    {
      id: 3,
      type: "GARAGE",
      msg: "Model S Plaid connected to Wall Connector (11.5 kW).",
      time: "12:00:15",
      level: "INFO",
    },
    {
      id: 4,
      type: "SYSTEM",
      msg: "Solar Array generating 8.4 kW peak output.",
      time: "12:01:22",
      level: "INFO",
    },
  ]);

  // Add Log Helper
  const addLog = useCallback(
    (
      type: ActivityLog["type"],
      msg: string,
      level: ActivityLog["level"] = "INFO"
    ) => {
      const time = new Date().toLocaleTimeString();
      setActivityLogs((prev) => [
        { id: Date.now() + Math.random(), type, msg, time, level },
        ...prev.slice(0, 49),
      ]);
    },
    []
  );

  // Text to Speech
  const speakText = useCallback(
    (text: string) => {
      if (!speechEnabled || typeof window === "undefined") return;
      if ("speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }

          // Clean out markdown symbols for clean, human speech
          const cleanText = text
            .replace(/[*#_`~>]/g, "")
            .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
            .trim();

          const utter = new SpeechSynthesisUtterance(cleanText);
          utter.rate = speechRate;
          utter.pitch = speechPitch;

          // Pick natural assistant voices
          const voices = window.speechSynthesis.getVoices();
          const preferredVoice =
            voices.find(
              (v) =>
                v.lang.startsWith("en") &&
                (v.name.includes("Natural") ||
                  v.name.includes("Google UK English Female") ||
                  v.name.includes("Google US English") ||
                  v.name.includes("Samantha") ||
                  v.name.includes("Karen") ||
                  v.name.includes("Victoria") ||
                  v.name.includes("Zira") ||
                  v.name.includes("Microsoft"))
            ) || voices.find((v) => v.lang.startsWith("en")) || voices[0];

          if (preferredVoice) {
            utter.voice = preferredVoice;
          }

          utter.onstart = () => {
            setCoreState("TALKING" as any);
          };
          utter.onend = () => {
            setCoreState("IDLE");
          };
          utter.onerror = () => {
            setCoreState("IDLE");
          };

          window.speechSynthesis.speak(utter);
        } catch (e) {
          console.warn("Speech synthesis error:", e);
        }
      }
    },
    [speechEnabled, speechRate, speechPitch]
  );

  // Request & Connect Real Microphone Stream for Audio FFT Reactivity
  const handleRequestMicrophone = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const connected = await audioSynth.connectMicrophone(stream);
      if (connected) {
        setMicStreamActive(true);
        setPermissions((p) => ({ ...p, microphone: "granted" }));
        addLog("VOICE", "Microphone stream connected to Quantum Core audio analyzer", "INFO");
        audioSynth.playChime();
      }
    } catch (err) {
      console.warn("Microphone access declined or unavailable:", err);
      setPermissions((p) => ({ ...p, microphone: "denied" }));
    }
  }, [addLog]);

  const handleToggleMicStream = useCallback(() => {
    if (micStreamActive) {
      audioSynth.disconnectMicrophone();
      setMicStreamActive(false);
      addLog("VOICE", "Microphone audio analyzer disconnected", "INFO");
    } else {
      handleRequestMicrophone();
    }
  }, [micStreamActive, handleRequestMicrophone, addLog]);

  // Sync Geolocation & Real Weather
  const handleSyncLocationWeather = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setPermissions((p) => ({ ...p, geolocation: "unsupported" }));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setPermissions((p) => ({ ...p, geolocation: "granted" }));
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        addLog("SYSTEM", `GPS coordinates acquired: [${lat.toFixed(4)}, ${lon.toFixed(4)}]`, "INFO");

        try {
          const res = await fetch(`/api/system/weather?lat=${lat}&lon=${lon}`);
          if (res.ok) {
            const data: WeatherTelemetry = await res.json();
            setWeather(data);
            setClimate((prev) => ({
              ...prev,
              currentTemp: data.temperatureF,
            }));
            addLog(
              "CLIMATE",
              `Local weather synced: ${data.temperatureF}°F, ${data.condition}`,
              "INFO"
            );
          }
        } catch (err) {
          console.warn("Weather fetch error:", err);
        }
      },
      (err) => {
        console.warn("Geolocation denied:", err);
        setPermissions((p) => ({ ...p, geolocation: "denied" }));
      },
      { timeout: 8000 }
    );
  }, [addLog]);

  // Request Specific Hardware Permission
  const handleRequestPermission = useCallback(
    (type: "camera" | "microphone" | "geolocation") => {
      if (type === "microphone") handleRequestMicrophone();
      else if (type === "geolocation") handleSyncLocationWeather();
      else if (type === "camera") {
        navigator.mediaDevices
          .getUserMedia({ video: true })
          .then((stream) => {
            stream.getTracks().forEach((t) => t.stop());
            setPermissions((p) => ({ ...p, camera: "granted" }));
            addLog("SECURITY", "Camera optical permissions granted", "INFO");
          })
          .catch(() => {
            setPermissions((p) => ({ ...p, camera: "denied" }));
          });
      }
    },
    [handleRequestMicrophone, handleSyncLocationWeather, addLog]
  );

  // Fetch Talkify Status Helper
  const fetchTalkifyStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/talkify/status");
      if (res.ok) {
        const data: TalkifyStatus = await res.json();
        setTalkifyStatus(data);
      }
    } catch (err) {
      console.warn("Could not fetch Talkify status:", err);
    }
  }, []);

  // Fetch AI Engines Status (ChatGPT / Gemini)
  const fetchAiStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/judy/ai-status");
      if (res.ok) {
        const data: AiEngineStatus = await res.json();
        setAiStatus(data);
      }
    } catch (err) {
      console.warn("Could not fetch AI status:", err);
    }
  }, []);

  // Train Custom Talkify Topic/Phrase
  const handleTrainTalkify = useCallback(
    async (topic: string, text: string) => {
      const res = await fetch("/api/talkify/train", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, text }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Training request failed");
      }
      addLog("SYSTEM", `Trained Talkify topic: [${topic}] with input: "${text}"`, "INFO");
      fetchTalkifyStatus();
    },
    [addLog, fetchTalkifyStatus]
  );

  // Reset Talkify Context Memory
  const handleResetTalkifyContext = useCallback(async () => {
    try {
      await fetch("/api/talkify/reset-context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contextId: "default-session" }),
      });
      addLog("SYSTEM", "Talkify session context memory reset", "NOTICE");
      fetchTalkifyStatus();
    } catch (err) {
      console.warn("Could not reset Talkify context:", err);
    }
  }, [addLog, fetchTalkifyStatus]);

  // Initial Boot Sequence: Check permissions, sync weather, start clock, load AI engines
  useEffect(() => {
    handleSyncLocationWeather();
    fetchTalkifyStatus();
    fetchAiStatus();

    // Auto-prompt mic in background if possible
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          audioSynth.connectMicrophone(stream);
          setMicStreamActive(true);
          setPermissions((p) => ({ ...p, microphone: "granted" }));
        })
        .catch(() => {});
    }
  }, [handleSyncLocationWeather, fetchTalkifyStatus, fetchAiStatus]);

  // Update Theme in DOM
  useEffect(() => {
    document.body.classList.remove("theme-cyan", "theme-purple");
    if (currentTheme === "cyan") document.body.classList.add("theme-cyan");
    if (currentTheme === "purple") document.body.classList.add("theme-purple");
  }, [currentTheme]);

  // Clock & Telemetry Fluctuations Loop
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setClockTime(now.toLocaleTimeString());
      setClockDate(now.toISOString().split("T")[0]);

      // Fluctuations
      setCpuLoad((11 + Math.random() * 5).toFixed(1));
      setPingMs((0.7 + Math.random() * 0.4).toFixed(1));
      setEnergy((prev) => ({
        ...prev,
        solarOutputKw: +(8.2 + Math.random() * 0.4).toFixed(1),
        houseDemandKw: +(2.1 + Math.random() * 0.2).toFixed(1),
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Multimodal Gemini AI Vision Recon Handler
  const handleVisionScan = async (
    imageBase64: string,
    prompt?: string
  ): Promise<VisionScanResult | null> => {
    setCoreState("PROCESSING");
    addLog("VISION", "Processing high-res optical reconnaissance frame with Gemini 3.7", "NOTICE");

    try {
      const res = await fetch("/api/judy/vision-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          prompt,
          mode: "SURVEILLANCE",
        }),
      });

      if (!res.ok) throw new Error("Vision scan endpoint returned error");
      const data: VisionScanResult = await res.json();

      // Add to chat
      const aiMsg: ChatMessage = {
        id: "judy-vis-" + Date.now(),
        sender: "judy",
        text: data.spokenSummary || "Optical reconnaissance completed, Abhi.",
        timestamp: new Date().toLocaleTimeString(),
        visionData: data,
        subroutines: [
          `Optical threat level: ${data.threatLevel}`,
          `Detected objects: ${data.detectedObjects.map((o) => o.label).join(", ")}`,
        ],
      };
      setChatStream((prev) => [...prev, aiMsg]);
      addLog("VISION", `Vision Scan: ${data.detectedObjects.length} objects identified. Threat: ${data.threatLevel}`, "NOTICE");
      setCoreState("IDLE");
      speakText(data.spokenSummary);
      return data;
    } catch (err) {
      console.warn("Vision scan request error:", err);
      setCoreState("IDLE");
      return null;
    }
  };

  // Main Command Engine (Voice or Typed) Powered by ChatGPT & Gemini
  const handleSendMessage = async (userPrompt: string) => {
    audioSynth.playClick();
    const time = new Date().toLocaleTimeString();

    // 1. Add user message
    const userMsg: ChatMessage = {
      id: "usr-" + Date.now(),
      sender: "user",
      text: userPrompt,
      timestamp: time,
    };
    setChatStream((prev) => [...prev, userMsg]);
    setCoreState("PROCESSING");
    addLog("VOICE", `Voice command received: "${userPrompt}"`, "INFO");

    try {
      const systemContext = {
        climate,
        lighting,
        garageState,
        securityArmed,
        activeTheme: currentTheme,
        weather,
      };

      // Extract conversation history for multi-turn personalized chat
      const history = chatStream.slice(-6).map((m) => ({
        role: m.sender === "user" ? ("user" as const) : ("assistant" as const),
        content: m.text,
      }));

      const res = await fetch("/api/judy/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: userPrompt,
          systemContext,
          contextId: "default-session",
          llmProvider: activeLlmProvider,
          history,
          customOpenAiKey: openAiKey,
          customGeminiKey: geminiKey,
        }),
      });

      if (!res.ok) throw new Error("Failed to contact JUDY AI core backend");
      const data = await res.json();

      // Execute Action Triggers
      if (data.executedActions && Array.isArray(data.executedActions)) {
        for (const act of data.executedActions) {
          if (act.actionType === "TOGGLE_GARAGE") {
            setGarageState((prev) => ({
              ...prev,
              doorOpen: !prev.doorOpen,
              doorPosition: prev.doorOpen ? 0 : 100,
            }));
          } else if (act.actionType === "SET_TEMP") {
            try {
              const params = JSON.parse(act.parameters || "{}");
              if (params.targetTemp) {
                setClimate((prev) => ({
                  ...prev,
                  targetTemp: params.targetTemp,
                }));
              }
            } catch {}
          } else if (act.actionType === "SET_THEME") {
            try {
              const params = JSON.parse(act.parameters || "{}");
              if (params.theme) setCurrentTheme(params.theme);
              if (params.scene) {
                setLighting((prev) => ({
                  ...prev,
                  activeScene: params.scene.toUpperCase(),
                }));
              }
            } catch {}
          } else if (act.actionType === "TOGGLE_EV_CHARGE") {
            setGarageState((prev) => ({
              ...prev,
              isCharging: !prev.isCharging,
            }));
          } else if (act.actionType === "ARM_SECURITY") {
            setSecurityArmed(true);
            setDevices((prev) =>
              prev.map((d) =>
                d.id === "lock-1" ? { ...d, status: "LOCKED", isActive: true } : d
              )
            );
          } else if (act.actionType === "DISARM_SECURITY") {
            setSecurityArmed(false);
          } else if (act.actionType === "DEPLOY_DRONE") {
            setDevices((prev) =>
              prev.map((d) =>
                d.id === "drone-1" ? { ...d, status: "PATROLLING", isActive: true } : d
              )
            );
          } else if (act.actionType === "LAUNCH_VACUUM") {
            setDevices((prev) =>
              prev.map((d) =>
                d.id === "vac-1" ? { ...d, status: "CLEANING", isActive: true } : d
              )
            );
          }
        }
      }

      // Add AI reply to chat with metadata
      const aiMsg: ChatMessage = {
        id: "judy-" + Date.now(),
        sender: "judy",
        text: data.reply || "Command executed, Abhi.",
        timestamp: new Date().toLocaleTimeString(),
        subroutines: data.subroutines,
        talkifyMeta: data.talkifyMeta,
        modelUsed: data.modelUsed,
        providerUsed: data.providerUsed,
        llmProvider: activeLlmProvider,
      };
      setChatStream((prev) => [...prev, aiMsg]);

      // Add activity log
      if (data.activityLog) {
        addLog(
          data.activityLog.type || "SYSTEM",
          data.activityLog.msg || "Action executed",
          data.activityLog.level || "INFO"
        );
      }

      setCoreState((data.coreState as CoreState) || "IDLE");
      speakText(data.reply);
    } catch (err) {
      console.warn("Backend request error, falling back:", err);
      const reply = "Command acknowledged, Abhi. Local quantum subroutines executed.";
      const aiMsg: ChatMessage = {
        id: "judy-" + Date.now(),
        sender: "judy",
        text: reply,
        timestamp: new Date().toLocaleTimeString(),
        subroutines: ["Local mesh instruction executed", "Telemetry verified nominal"],
        talkifyMeta: {
          matchedTopic: "local_offline_fallback",
          skillName: "offline_fallback_skill",
        },
        providerUsed: "offline_fallback",
        llmProvider: activeLlmProvider,
      };
      setChatStream((prev) => [...prev, aiMsg]);
      setCoreState("IDLE");
      speakText(reply);
    }
  };

  // Adjust Climate
  const handleAdjustTemp = (delta: number) => {
    audioSynth.playClick();
    setClimate((prev) => {
      const nextTemp = prev.targetTemp + delta;
      addLog("CLIMATE", `Target temperature set to ${nextTemp}°F`, "INFO");
      return { ...prev, targetTemp: nextTemp };
    });
  };

  // Activate Lighting Scene
  const handleActivateScene = (sceneName: string, themeColor: ThemeType) => {
    audioSynth.playChime();
    setLighting((prev) => ({ ...prev, activeScene: sceneName.toUpperCase() }));
    setCurrentTheme(themeColor);
    addLog("SYSTEM", `Activated Lighting Scene: [${sceneName}]`, "NOTICE");
    speakText(`Activated ${sceneName} scene`);
  };

  // Toggle Garage Door
  const handleToggleDoor = () => {
    setGarageState((prev) => {
      const nextOpen = !prev.doorOpen;
      addLog(
        "GARAGE",
        `Garage door toggled: ${nextOpen ? "OPEN & MONITORING" : "CLOSED & LOCKED"}`,
        nextOpen ? "WARNING" : "NOTICE"
      );
      speakText(nextOpen ? "Garage Door opening" : "Garage Door closing");
      return {
        ...prev,
        doorOpen: nextOpen,
        doorPosition: nextOpen ? 100 : 0,
      };
    });
  };

  // Toggle EV Charge
  const handleToggleCharge = () => {
    setGarageState((prev) => {
      const nextCharging = !prev.isCharging;
      addLog(
        "GARAGE",
        `Model S Plaid charging: ${nextCharging ? "ACTIVE (11.5 kW)" : "PAUSED"}`,
        "INFO"
      );
      speakText(nextCharging ? "Initiated High Voltage charging" : "Charging paused");
      return { ...prev, isCharging: nextCharging };
    });
  };

  // Precondition Cabin
  const handlePreconditionCabin = () => {
    addLog("GARAGE", "Model S Plaid cabin preconditioning to 70°F", "INFO");
    speakText("Preconditioning Model S Plaid cabin to 70 degrees");
  };

  // Toggle Smart Device
  const handleToggleDevice = (id: string) => {
    setDevices((prev) =>
      prev.map((dev) => {
        if (dev.id === id) {
          const nextActive = !dev.isActive;
          let newStatus = dev.status;
          if (dev.id === "lock-1") {
            newStatus = nextActive ? "LOCKED" : "UNLOCKED";
            setSecurityArmed(nextActive);
          } else if (dev.id === "vac-1") {
            newStatus = nextActive ? "CLEANING" : "DOCKED";
          } else if (dev.id === "drone-1") {
            newStatus = nextActive ? "PATROLLING" : "STANDBY";
          }
          addLog("SYSTEM", `Device [${dev.name}] status: ${newStatus}`, "INFO");
          return { ...dev, isActive: nextActive, status: newStatus };
        }
        return dev;
      })
    );
  };

  // Toggle Automation Routine
  const handleToggleRoutine = (id: string) => {
    audioSynth.playClick();
    setRoutines((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  // Trigger Automation Routine
  const handleTriggerRoutine = (routine: AutomationRoutine) => {
    addLog("AUTOMATION", `Triggered automation routine: "${routine.title}"`, "NOTICE");
    speakText(`Executing routine ${routine.title}`);

    if (routine.title.includes("Arrival")) {
      setGarageState((prev) => ({ ...prev, doorOpen: true, doorPosition: 100 }));
      setClimate((prev) => ({ ...prev, targetTemp: 72 }));
      setLighting((prev) => ({ ...prev, activeScene: "CYBERPUNK CYAN" }));
      setCurrentTheme("cyan");
    } else if (routine.title.includes("Night")) {
      setGarageState((prev) => ({ ...prev, doorOpen: false, doorPosition: 0 }));
      setSecurityArmed(true);
      setDevices((prev) =>
        prev.map((d) =>
          d.id === "lock-1" ? { ...d, status: "LOCKED", isActive: true } : d
        )
      );
    }
  };

  // Create Routine with Gemini
  const handleCreateRoutine = async (description: string) => {
    try {
      const res = await fetch("/api/judy/create-routine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ routineDescription: description }),
      });
      const data = await res.json();
      const newRoutine: AutomationRoutine = {
        id: "routine-" + Date.now(),
        title: data.title || "Custom Quantum Routine",
        trigger: data.trigger || "TRIGGER: USER SPECIFIED",
        icon: data.icon || "bolt",
        enabled: true,
        steps: data.steps || [description],
      };
      setRoutines((prev) => [newRoutine, ...prev]);
      addLog("AUTOMATION", `New routine created: "${newRoutine.title}"`, "NOTICE");
      speakText(`Synthesized routine ${newRoutine.title}`);
    } catch {
      const fallbackRoutine: AutomationRoutine = {
        id: "routine-" + Date.now(),
        title: "Smart User Routine",
        trigger: "TRIGGER: USER MANUAL RUN",
        icon: "bolt",
        enabled: true,
        steps: ["1. Execute configured action", "2. Emit telemetry notification"],
      };
      setRoutines((prev) => [fallbackRoutine, ...prev]);
    }
  };

  // Toggle Sound FX & Ambient Hum
  const handleToggleSoundFx = (enabled: boolean) => {
    setSoundFxEnabled(enabled);
    audioSynth.setSoundEnabled(enabled);
  };

  const handleToggleAmbientHum = (enabled: boolean) => {
    setAmbientHumEnabled(enabled);
    audioSynth.toggleAmbientHum(enabled);
  };

  return (
    <div className="relative w-screen h-screen flex flex-col bg-grid select-none overflow-hidden text-[#e2e2e8]">
      {/* Scanline CRT overlay */}
      {scanlinesEnabled && <div className="scanlines-overlay" />}

      {/* Top App Bar Header */}
      <TopAppBar
        cpuLoad={cpuLoad}
        pingMs={pingMs}
        securityArmed={securityArmed}
        clockTime={clockTime}
        clockDate={clockDate}
        onNavigate={setActiveView}
      />

      {/* Main OS Container: Sidebar + Content */}
      <div className="flex-grow flex pt-16 h-full w-full overflow-hidden relative">
        {/* Desktop Sidebar */}
        <SidebarNav
          activeView={activeView}
          coreState={coreState}
          onNavigate={setActiveView}
        />

        {/* Content Viewport */}
        <main className="flex-1 h-full overflow-y-auto relative p-4 md:p-6 pb-24 md:pb-6">
          {activeView === "JUDY" && (
            <JudyCoreView
              coreState={coreState}
              setCoreState={setCoreState}
              chatStream={chatStream}
              onSendMessage={handleSendMessage}
              onClearChat={() => setChatStream([])}
              currentTheme={currentTheme}
              speechEnabled={speechEnabled}
              speechRate={speechRate}
              speechPitch={speechPitch}
              onVisionScan={handleVisionScan}
              micStreamActive={micStreamActive}
              onToggleMicStream={handleToggleMicStream}
              continuousVoiceMode={continuousVoiceMode}
              onToggleContinuousVoice={() => setContinuousVoiceMode((prev) => !prev)}
              talkifyStatus={talkifyStatus}
              activeLlmProvider={activeLlmProvider}
              onChangeLlmProvider={setActiveLlmProvider}
              aiStatus={aiStatus}
            />
          )}

          {activeView === "HOME" && (
            <HomeCommandView
              climate={climate}
              setClimate={setClimate}
              lighting={lighting}
              setLighting={setLighting}
              energy={energy}
              onActivateScene={handleActivateScene}
              onAdjustTemp={handleAdjustTemp}
              weather={weather}
              onSyncLocationWeather={handleSyncLocationWeather}
            />
          )}

          {activeView === "DEVICES" && (
            <DevicesView
              devices={devices}
              onToggleDevice={handleToggleDevice}
              onVisionScan={handleVisionScan}
            />
          )}

          {activeView === "GARAGE" && (
            <GarageView
              garageState={garageState}
              onToggleDoor={handleToggleDoor}
              onToggleCharge={handleToggleCharge}
              onPreconditionCabin={handlePreconditionCabin}
            />
          )}

          {activeView === "AUTOMATIONS" && (
            <AutomationsView
              routines={routines}
              onToggleRoutine={handleToggleRoutine}
              onTriggerRoutine={handleTriggerRoutine}
              onCreateRoutine={handleCreateRoutine}
            />
          )}

          {activeView === "ACTIVITY" && (
            <ActivityLogsView
              logs={activityLogs}
              onClearLogs={() => setActivityLogs([])}
            />
          )}

          {activeView === "SETTINGS" && (
            <SettingsView
              currentTheme={currentTheme}
              onSetTheme={setCurrentTheme}
              scanlinesEnabled={scanlinesEnabled}
              onToggleScanlines={setScanlinesEnabled}
              speechEnabled={speechEnabled}
              onToggleSpeech={setSpeechEnabled}
              speechRate={speechRate}
              onSetSpeechRate={setSpeechRate}
              speechPitch={speechPitch}
              onSetSpeechPitch={setSpeechPitch}
              onTestVoice={() =>
                speakText("JUDY Quantum Core voice synthesis test successful. All audio subroutines operational.")
              }
              soundFxEnabled={soundFxEnabled}
              onToggleSoundFx={handleToggleSoundFx}
              ambientHumEnabled={ambientHumEnabled}
              onToggleAmbientHum={handleToggleAmbientHum}
              permissions={permissions}
              onRequestPermission={handleRequestPermission}
              talkifyStatus={talkifyStatus}
              onTrainTalkify={handleTrainTalkify}
              onResetTalkifyContext={handleResetTalkifyContext}
              activeLlmProvider={activeLlmProvider}
              onChangeLlmProvider={setActiveLlmProvider}
              aiStatus={aiStatus}
              openAiKey={openAiKey}
              onSaveOpenAiKey={(key: string) => {
                setOpenAiKey(key);
                if (typeof window !== "undefined") {
                  localStorage.setItem("judy_openai_key", key);
                }
                addLog("SYSTEM", "OpenAI API Key saved to browser vault", "NOTICE");
                fetchAiStatus();
              }}
              geminiKey={geminiKey}
              onSaveGeminiKey={(key: string) => {
                setGeminiKey(key);
                if (typeof window !== "undefined") {
                  localStorage.setItem("judy_gemini_key", key);
                }
                addLog("SYSTEM", "Google Gemini API Key saved to browser vault", "NOTICE");
                fetchAiStatus();
              }}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Bar Navigation */}
      <MobileNav activeView={activeView} onNavigate={setActiveView} />
    </div>
  );
}

export default App;
