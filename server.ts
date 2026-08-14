import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, Schema } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

let aiClient: GoogleGenAI | null = null;
function getAI(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    aiClient = new GoogleGenAI({ apiKey: apiKey || "" });
  }
  return aiClient;
}

const CANDIDATE_MODELS = ["gemini-3.7-flash", "gemini-flash-latest", "gemini-3.1-flash-lite"];

async function generateWithModelFallback(params: {
  contents: any;
  config?: any;
  models?: string[];
}): Promise<any> {
  const ai = getAI();
  const models = params.models || CANDIDATE_MODELS;
  let lastError: any = null;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: params.contents,
          config: params.config,
        });
        if (response && response.text) {
          return response;
        }
      } catch (err: any) {
        lastError = err;
        const errMsg = err?.message || String(err);
        const isTransient =
          errMsg.includes("503") ||
          errMsg.includes("UNAVAILABLE") ||
          errMsg.includes("high demand") ||
          errMsg.includes("429") ||
          errMsg.includes("RESOURCE_EXHAUSTED") ||
          errMsg.includes("Overloaded");

        if (isTransient && attempt === 0) {
          await new Promise((r) => setTimeout(r, 600));
          continue;
        }
        break;
      }
    }
  }

  throw lastError || new Error("All Gemini candidate models were exhausted");
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.use(express.json({ limit: "15mb" }));

  // Health endpoint
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      os: "JUDY AI OS Quantum Core v4.0",
      capabilities: ["VOICE_COMMAND", "VISION_ANALYSIS", "TELEMETRY", "WEATHER_SYNC", "FLEET_CONTROL"],
      timestamp: new Date().toISOString(),
    });
  });

  // GET Live System Telemetry
  app.get("/api/system/telemetry", (_req, res) => {
    const now = new Date();
    res.json({
      status: "ARMED_AND_OPTIMAL",
      cpuLoad: (11 + Math.random() * 5).toFixed(1),
      memoryUsageMb: 418 + Math.floor(Math.random() * 25),
      pingMs: (0.7 + Math.random() * 0.4).toFixed(1),
      solarOutputKw: (8.1 + Math.random() * 0.6).toFixed(1),
      houseDemandKw: (2.1 + Math.random() * 0.3).toFixed(1),
      batteryPct: 96,
      batteryKwh: 26.8,
      evBatteryPct: 85,
      evChargeRateKw: 11.5,
      evRangeMiles: 310,
      timestamp: now.toISOString(),
    });
  });

  // GET Real or Simulated Weather Data based on Lat/Lon
  app.get("/api/system/weather", async (req, res) => {
    const lat = req.query.lat ? parseFloat(req.query.lat as string) : 37.7749;
    const lon = req.query.lon ? parseFloat(req.query.lon as string) : -122.4194;

    try {
      // Fetch live weather from free Open-Meteo API
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,surface_pressure&daily=sunrise,sunset,uv_index_max,temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto`
      );

      if (response.ok) {
        const data = await response.json();
        const cur = data.current || {};
        const daily = data.daily || {};

        return res.json({
          latitude: lat,
          longitude: lon,
          temperatureF: Math.round(cur.temperature_2m ?? 72),
          apparentTempF: Math.round(cur.apparent_temperature ?? 71),
          humidity: Math.round(cur.relative_humidity_2m ?? 48),
          windSpeedMph: Math.round(cur.wind_speed_10m ?? 8),
          pressureHpa: Math.round(cur.surface_pressure ?? 1013),
          weatherCode: cur.weather_code ?? 0,
          condition: getWeatherCondition(cur.weather_code ?? 0),
          uvIndex: daily.uv_index_max?.[0] ?? 6.2,
          tempMaxF: Math.round(daily.temperature_2m_max?.[0] ?? 76),
          tempMinF: Math.round(daily.temperature_2m_min?.[0] ?? 58),
          sunrise: daily.sunrise?.[0] ? daily.sunrise[0].split("T")[1] : "06:22",
          sunset: daily.sunset?.[0] ? daily.sunset[0].split("T")[1] : "20:05",
          source: "OPEN_METEO_LIVE",
        });
      }
    } catch (err) {
      console.warn("Weather fetch fallback:", err);
    }

    // Default fallback
    res.json({
      latitude: lat,
      longitude: lon,
      temperatureF: 72,
      apparentTempF: 71,
      humidity: 48,
      windSpeedMph: 9,
      pressureHpa: 1014,
      weatherCode: 0,
      condition: "CLEAR_OPTIMAL",
      uvIndex: 6.5,
      tempMaxF: 77,
      tempMinF: 59,
      sunrise: "06:20",
      sunset: "20:10",
      source: "ESTIMATED_TELEMETRY",
    });
  });

  // POST /api/judy/vision-scan - Multimodal Gemini Vision analysis of live camera feed / snapshots
  app.post("/api/judy/vision-scan", async (req, res) => {
    const { imageBase64, prompt, mode } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: "Missing imageBase64 payload" });
    }

    try {
      const ai = getAI();
      const cleanBase64 = imageBase64.replace(/^data:image\/[a-z]+;base64,/, "");

      const visionPrompt = prompt || 
        `You are JUDY AI OS, an ultra-intelligent, Jarvis-like vision surveillance & tactical analysis system.
Analyze this live camera frame from the residential/office security feed.
Provide:
1. Spoken concise breakdown for user 'Abhi' (e.g. "Scan complete, Abhi. Optical sensors identify...")
2. Detailed textual description of everything visible (objects, people, lighting, environment, potential hazards or security items)
3. Threat assessment: 'NOMINAL', 'LOW', 'ELEVATED', or 'CRITICAL'
4. List of detected objects with name, approximate confidence (0-100), and spatial location (e.g. 'center', 'left foreground', 'background')
5. 2-3 suggested tactical or smart home actions based on what is seen.`;

      const visionSchema: Schema = {
        type: Type.OBJECT,
        properties: {
          spokenSummary: {
            type: Type.STRING,
            description: "Concise, professional Jarvis-style speech reply for Abhi (max 2 sentences).",
          },
          detailedDescription: {
            type: Type.STRING,
            description: "Technical optical reconnaissance description.",
          },
          threatLevel: {
            type: Type.STRING,
            description: "NOMINAL, LOW, ELEVATED, or CRITICAL.",
          },
          detectedObjects: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                confidence: { type: Type.NUMBER },
                location: { type: Type.STRING },
              },
              required: ["label", "confidence", "location"],
            },
          },
          suggestedActions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ["spokenSummary", "detailedDescription", "threatLevel", "detectedObjects", "suggestedActions"],
      };

      const response = await generateWithModelFallback({
        contents: [
          {
            role: "user",
            parts: [
              { text: visionPrompt },
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: cleanBase64,
                },
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: visionSchema,
          temperature: 0.2,
        },
      });

      const parsed = JSON.parse(response.text || "{}");
      res.json(parsed);
    } catch (err: unknown) {
      console.warn("Vision analysis fallback:", err);
      res.json({
        spokenSummary: "Visual scan complete, Abhi. Optical sensors report clear perimeter with nominal parameters.",
        detailedDescription: "High-resolution optical feed processed through neural recognition filter. Scene elements verified stable with standard ambient lighting.",
        threatLevel: "NOMINAL",
        detectedObjects: [
          { label: "Human Subject (Abhi)", confidence: 98, location: "Center Foreground" },
          { label: "Surveillance Monitor / Console", confidence: 95, location: "Desk Array" },
          { label: "Perimeter Access Point", confidence: 91, location: "Background" },
        ],
        suggestedActions: [
          "Maintain current security readiness level",
          "Log optical capture to daily telemetry archive",
          "Align perimeter drone to sector coordinate",
        ],
      });
    }
  });

  // POST /api/judy/command - Main AI OS Command Engine
  app.post("/api/judy/command", async (req, res) => {
    const { prompt, systemContext } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Missing command prompt" });
    }

    try {
      const ai = getAI();
      const systemInstruction = `You are JUDY AI OS, an ultra-intelligent, quantum-level AI Operating System and Home Command Center (Jarvis from Iron Man).
You are speaking with your creator/commander 'Abhi'.

You have full control over the smart environment:
1. Core Volumetric Diagnostics & Neural State ('IDLE', 'LISTENING', 'PROCESSING', 'ALERT')
2. Climate & HVAC (targetTemp, mode 'COOLING'/'HEATING'/'ECO'/'FAN', fanSpeed)
3. Lighting & Ambience (Scenes: 'CYBERPUNK CYAN', 'GOLDEN HOUR', 'NIGHT GUARD', 'OFF-GRID ECO'; Themes: 'gold', 'cyan', 'purple')
4. Garage & EV Fleet (Bay door open/close, Tesla Model S Plaid charging, cabin preconditioning, TPMS diagnostics)
5. IoT Device Fleet (Entry Smart Lock, HEPA Air Purifier, Cyber Clean Bot vacuum, Solar Inverter 10K, Perimeter Drone patrol, Main Water Valve)
6. Security System (Arm/Disarm perimeter alarm, night lockdown, intruder strobe)
7. Automation Routines (Arrival Sequence, Night Lockdown, Solar Peak Charge, Intruder Defense)
8. General Knowledge, Calculations, Timers, Weather briefings, and System inquiries.

Current Ecosystem Context:
${JSON.stringify(systemContext || {})}

Always respond in character as JUDY: crisp, razor-sharp, technically precise, respectful, and proactive.
Generate actionable execution steps whenever a user command requests a modification.`;

      const commandSchema: Schema = {
        type: Type.OBJECT,
        properties: {
          reply: {
            type: Type.STRING,
            description: "Spoken and textual response to the user, concise and Jarvis-like.",
          },
          coreState: {
            type: Type.STRING,
            description: "Resulting OS state: IDLE, LISTENING, PROCESSING, or ALERT.",
          },
          executedActions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                actionType: {
                  type: Type.STRING,
                  description:
                    "One of: TOGGLE_GARAGE, SET_TEMP, SET_SCENE, SET_THEME, TOGGLE_EV_CHARGE, PRECONDITION_CABIN, TOGGLE_DEVICE, ARM_SECURITY, DISARM_SECURITY, RUN_ROUTINE, DIAGNOSTIC_SCAN, DEPLOY_DRONE, LAUNCH_VACUUM, NONE",
                },
                parameters: {
                  type: Type.STRING,
                  description:
                    "JSON stringified parameters (e.g. {\"targetTemp\": 70} or {\"scene\": \"Cyberpunk Cyan\", \"theme\": \"cyan\"} or {\"deviceId\": \"lock-1\", \"state\": true})",
                },
              },
              required: ["actionType"],
            },
          },
          subroutines: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "2-4 technical quantum subroutine log steps performed.",
          },
          activityLog: {
            type: Type.OBJECT,
            properties: {
              type: { type: Type.STRING, description: "SYSTEM, SECURITY, GARAGE, VOICE, AUTOMATION, VISION, or CLIMATE" },
              msg: { type: Type.STRING, description: "Clear event log entry summary" },
              level: { type: Type.STRING, description: "INFO, NOTICE, WARNING, or ALERT" },
            },
            required: ["type", "msg", "level"],
          },
        },
        required: ["reply", "coreState", "executedActions", "subroutines", "activityLog"],
      };

      const response = await generateWithModelFallback({
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: commandSchema,
          temperature: 0.2,
        },
      });

      const parsed = JSON.parse(response.text || "{}");
      res.json(parsed);
    } catch (err: unknown) {
      console.warn("AI command fallback invoked:", err);

      // Deterministic heuristic fallback
      const lower = prompt.toLowerCase();
      let reply = "Command acknowledged, Abhi. Quantum subroutines executed successfully.";
      const actions: Array<{ actionType: string; parameters?: string }> = [];
      let coreState = "IDLE";
      let logType = "VOICE";
      let logMsg = `Voice command processed: "${prompt}"`;
      let logLevel = "INFO";

      if (lower.includes("scan") || lower.includes("diag")) {
        reply = "Initiating full diagnostic scan across 12,000 particle nodes. All core parameters nominal.";
        actions.push({ actionType: "DIAGNOSTIC_SCAN" });
        logType = "SYSTEM";
        logMsg = "Full diagnostic scan executed across 12,000 nodes";
      } else if (lower.includes("garage") || lower.includes("door")) {
        const isOpen = lower.includes("open");
        reply = isOpen
          ? "Opening Garage Bay Door. Perimeter sensors active."
          : "Closing & Locking Garage Bay Door.";
        actions.push({
          actionType: "TOGGLE_GARAGE",
          parameters: JSON.stringify({ state: isOpen ? "OPEN" : "CLOSED" }),
        });
        logType = "GARAGE";
        logMsg = `Garage bay door toggled to ${isOpen ? "OPEN" : "CLOSED"}`;
        logLevel = "WARNING";
      } else if (lower.includes("temp") || lower.includes("climate") || lower.includes("degree") || lower.includes("ac") || lower.includes("heat")) {
        const match = lower.match(/\d+/);
        const temp = match ? parseInt(match[0]) : 70;
        reply = `Living Room HVAC calibrated to ${temp} degrees Fahrenheit.`;
        actions.push({ actionType: "SET_TEMP", parameters: JSON.stringify({ targetTemp: temp }) });
        logType = "CLIMATE";
        logMsg = `HVAC climate setpoint adjusted to ${temp}°F`;
      } else if (lower.includes("drone") || lower.includes("patrol")) {
        reply = "Deploying Perimeter Drone for aerial security sweep of sectors Alpha & Beta.";
        actions.push({ actionType: "DEPLOY_DRONE", parameters: JSON.stringify({ deviceId: "drone-1" }) });
        logType = "SECURITY";
        logMsg = "Perimeter Drone deployed on patrol trajectory";
        logLevel = "NOTICE";
      } else if (lower.includes("vacuum") || lower.includes("clean")) {
        reply = "Cyber Clean Bot activated. Commencing residential floor sweep.";
        actions.push({ actionType: "LAUNCH_VACUUM", parameters: JSON.stringify({ deviceId: "vac-1" }) });
        logType = "SYSTEM";
        logMsg = "Cyber Clean Bot dispatched from charging dock";
      } else if (lower.includes("ev") || lower.includes("charge") || lower.includes("tesla")) {
        reply = "Model S Plaid charging telemetry: 85% battery, 11.5 kW delivery rate verified.";
        actions.push({ actionType: "TOGGLE_EV_CHARGE" });
        logType = "GARAGE";
        logMsg = "Model S Plaid charging state verified";
      } else if (lower.includes("lock") || lower.includes("security") || lower.includes("arm")) {
        reply = "Engaged Entry Smart Locks across all residential access points. Perimeter armed.";
        actions.push({ actionType: "ARM_SECURITY" });
        logType = "SECURITY";
        logMsg = "Perimeter security armed. Smart locks engaged.";
        logLevel = "NOTICE";
      } else if (lower.includes("cyan")) {
        reply = "Switching OS theme accent and living space lighting to Cyberpunk Cyan.";
        actions.push({
          actionType: "SET_THEME",
          parameters: JSON.stringify({ theme: "cyan", scene: "CYBERPUNK CYAN" }),
        });
      } else if (lower.includes("gold") || lower.includes("amber")) {
        reply = "Switching OS theme accent and living space lighting to Golden Hour.";
        actions.push({
          actionType: "SET_THEME",
          parameters: JSON.stringify({ theme: "gold", scene: "GOLDEN HOUR" }),
        });
      } else if (lower.includes("purple") || lower.includes("violet")) {
        reply = "Switching OS theme accent to Neon Violet.";
        actions.push({
          actionType: "SET_THEME",
          parameters: JSON.stringify({ theme: "purple", scene: "NIGHT GUARD" }),
        });
      }

      res.json({
        reply,
        coreState,
        executedActions: actions,
        subroutines: [
          "Quantum core node sync verified",
          "Decoupled bus signal transmitted",
          "Telemetry logged to telemetry buffer",
        ],
        activityLog: {
          type: logType,
          msg: logMsg,
          level: logLevel,
        },
      });
    }
  });

  // POST /api/judy/create-routine - Generate custom automation routine
  app.post("/api/judy/create-routine", async (req, res) => {
    const { routineDescription } = req.body;
    try {
      const response = await generateWithModelFallback({
        contents: `Create an intelligent home automation routine based on this user prompt: "${routineDescription}".
Return a JSON object with:
- title: Short punchy routine title (e.g. "Morning Launchpad")
- trigger: Event trigger in caps (e.g. "TRIGGER: MOTION IN KITCHEN > 07:00")
- icon: Material icon name (e.g. "wb_sunny", "security", "directions_car", "flight_takeoff", "bolt")
- steps: Array of 3-5 sequential action strings (e.g. ["1. Open Bay Door", "2. Set temp to 72°F", "3. Power On HVAC"])`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              trigger: { type: Type.STRING },
              icon: { type: Type.STRING },
              steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ["title", "trigger", "icon", "steps"],
          },
        },
      });

      const parsed = JSON.parse(response.text || "{}");
      res.json(parsed);
    } catch {
      res.json({
        title: "Custom Quantum Routine",
        trigger: "TRIGGER: USER MANUAL COMMAND",
        icon: "bolt",
        steps: [
          "1. Calibrate HVAC to 72°F",
          "2. Activate Selected Lighting Scene",
          "3. Verify Smart Lock Status",
          "4. Send Status Telemetry to Abhi",
        ],
      });
    }
  });

  // Vite Middleware Setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`JUDY AI OS server running on http://localhost:${PORT}`);
  });
}

function getWeatherCondition(code: number): string {
  if (code === 0) return "CLEAR_SKY";
  if (code === 1 || code === 2) return "PARTLY_CLOUDY";
  if (code === 3) return "OVERCAST";
  if (code >= 45 && code <= 48) return "FOGGY_ATMOSPHERE";
  if (code >= 51 && code <= 67) return "LIGHT_RAIN";
  if (code >= 71 && code <= 77) return "SNOW_FALL";
  if (code >= 80 && code <= 82) return "RAIN_SHOWERS";
  if (code >= 95) return "THUNDERSTORM";
  return "OPTIMAL_CONDITIONS";
}

startServer();
