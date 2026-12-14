import OpenAI from "openai";
import { GoogleGenAI, Type, Schema } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

export interface ChatMessageParam {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface JudyChatRequest {
  prompt: string;
  history?: ChatMessageParam[];
  systemContext?: any;
  provider?: "openai" | "gemini";
  model?: string;
  customOpenAiKey?: string;
  customGeminiKey?: string;
}

export interface JudyChatResponse {
  reply: string;
  coreState: "IDLE" | "LISTENING" | "PROCESSING" | "ALERT";
  executedActions: Array<{ actionType: string; parameters?: string }>;
  subroutines: string[];
  activityLog?: {
    type: "SYSTEM" | "SECURITY" | "GARAGE" | "VOICE" | "AUTOMATION" | "VISION" | "CLIMATE";
    msg: string;
    level: "INFO" | "NOTICE" | "WARNING" | "ALERT";
  };
  providerUsed: "openai" | "gemini" | "offline_fallback";
  modelUsed: string;
}

export class JudyChatEngine {
  private openaiClient: OpenAI | null = null;

  constructor() {
    this.initClients();
  }

  private initClients() {
    const openaiKey = process.env.OPENAI_API_KEY || "";
    if (openaiKey) {
      this.openaiClient = new OpenAI({ apiKey: openaiKey });
    }
  }

  public getStatus() {
    const hasOpenAiKey = Boolean(process.env.OPENAI_API_KEY);
    const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY);
    return {
      hasOpenAiKey,
      hasGeminiKey,
      defaultProvider: hasOpenAiKey ? "openai" : hasGeminiKey ? "gemini" : "offline_fallback",
      availableModels: {
        openai: ["gpt-4o-mini", "gpt-4o", "gpt-3.5-turbo"],
        gemini: ["gemini-2.5-flash", "gemini-1.5-flash", "gemini-2.0-flash"],
      },
    };
  }

  public async chat(req: JudyChatRequest): Promise<JudyChatResponse> {
    const openAiKey = req.customOpenAiKey || process.env.OPENAI_API_KEY || "";
    const geminiKey = req.customGeminiKey || process.env.GEMINI_API_KEY || "";

    const preferredProvider = req.provider || (openAiKey ? "openai" : geminiKey ? "gemini" : "openai");

    const systemPrompt = `You are JUDY AI OS, an ultra-intelligent, quantum-level AI operating system and conversational companion (inspired by J.A.R.V.I.S. from Iron Man).
You are having a direct voice & chat conversation with your creator/commander 'Abhi'.

You have full conversational intelligence across all topics (coding, physics, philosophy, everyday tasks, humor, science, brainstorming) and direct command over the smart environment:
- HVAC Climate Calibration (targetTemp)
- Garage Bay Doors and Tesla EV Charging
- Smart Locks & Perimeter Drone Patrol
- Cyber Clean Bot vacuum
- Hologram Themes ('cyan' for Cyberpunk Cyan, 'gold' for Golden Hour, 'purple' for Night Guard)

Current Ecosystem Telemetry:
${JSON.stringify(req.systemContext || {})}

Response Guidelines:
- Respond in character as JUDY: articulate, crisp, warm, respectful, sharp, and proactive.
- Speak naturally as if having an effortless conversation.
- If Abhi asks to do something in the house, acknowledge it naturally and it will automatically be executed.`;

    // 1. Try OpenAI ChatGPT if selected or available
    if (preferredProvider === "openai" || openAiKey) {
      try {
        const client = req.customOpenAiKey ? new OpenAI({ apiKey: req.customOpenAiKey }) : (this.openaiClient || new OpenAI({ apiKey: openAiKey }));
        const model = req.model || "gpt-4o-mini";

        const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
          { role: "system", content: systemPrompt },
        ];

        if (req.history && Array.isArray(req.history)) {
          for (const msg of req.history.slice(-8)) {
            messages.push({
              role: msg.role === "user" ? "user" : "assistant",
              content: msg.content,
            });
          }
        }

        messages.push({ role: "user", content: req.prompt });

        const completion = await client.chat.completions.create({
          model,
          messages,
          temperature: 0.7,
          max_tokens: 600,
        });

        const replyText = completion.choices[0]?.message?.content?.trim() || "Command acknowledged, Abhi.";
        const actions = this.extractActions(req.prompt, replyText);

        return {
          reply: replyText,
          coreState: "IDLE",
          executedActions: actions.actions,
          subroutines: [
            `ChatGPT model: ${model}`,
            `Tokens used: ${completion.usage?.total_tokens || "nominal"}`,
            "Quantum conversational stream synchronized",
          ],
          activityLog: actions.activityLog,
          providerUsed: "openai",
          modelUsed: model,
        };
      } catch (err: any) {
        console.warn("OpenAI chat error, trying Gemini fallback:", err?.message || err);
      }
    }

    // 2. Try Google Gemini if selected or as fallback
    if (geminiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey: geminiKey });
        const modelName = req.model || "gemini-2.5-flash";

        const response = await ai.models.generateContent({
          model: modelName,
          contents: req.prompt,
          config: {
            systemInstruction: systemPrompt,
            temperature: 0.7,
          },
        });

        const replyText = response.text || "Command acknowledged, Abhi.";
        const actions = this.extractActions(req.prompt, replyText);

        return {
          reply: replyText,
          coreState: "IDLE",
          executedActions: actions.actions,
          subroutines: [
            `Gemini model: ${modelName}`,
            "Multimodal reasoning core operational",
            "Context buffer updated",
          ],
          activityLog: actions.activityLog,
          providerUsed: "gemini",
          modelUsed: modelName,
        };
      } catch (geminiErr: any) {
        console.warn("Gemini chat error:", geminiErr?.message || geminiErr);
      }
    }

    // 3. Fallback if API keys are missing or network error
    const fallbackReply = `Hello Abhi! I have received your message: "${req.prompt}". All local quantum subroutines are online and operational.`;
    const actions = this.extractActions(req.prompt, fallbackReply);

    return {
      reply: fallbackReply,
      coreState: "IDLE",
      executedActions: actions.actions,
      subroutines: [
        "Local offline fallback mode active",
        "Configure OpenAI or Gemini API key in Settings for full generative intelligence",
      ],
      activityLog: actions.activityLog,
      providerUsed: "offline_fallback",
      modelUsed: "Local Quantum Engine",
    };
  }

  private extractActions(userPrompt: string, replyText: string) {
    const lower = (userPrompt + " " + replyText).toLowerCase();
    const actions: Array<{ actionType: string; parameters?: string }> = [];
    let logType: "SYSTEM" | "SECURITY" | "GARAGE" | "VOICE" | "AUTOMATION" | "VISION" | "CLIMATE" = "VOICE";
    let logMsg = `Conversational command: "${userPrompt}"`;
    let logLevel: "INFO" | "NOTICE" | "WARNING" | "ALERT" = "INFO";

    if (lower.includes("garage") || lower.includes("door")) {
      const isOpen = lower.includes("open");
      actions.push({
        actionType: "TOGGLE_GARAGE",
        parameters: JSON.stringify({ state: isOpen ? "OPEN" : "CLOSED" }),
      });
      logType = "GARAGE";
      logMsg = `Garage bay door toggled to ${isOpen ? "OPEN" : "CLOSED"}`;
      logLevel = "NOTICE";
    }

    if (lower.includes("temp") || lower.includes("climate") || lower.includes("degree")) {
      const match = userPrompt.match(/\d+/);
      const temp = match ? parseInt(match[0]) : 70;
      actions.push({ actionType: "SET_TEMP", parameters: JSON.stringify({ targetTemp: temp }) });
      logType = "CLIMATE";
      logMsg = `HVAC setpoint adjusted to ${temp}°F`;
    }

    if (lower.includes("cyan")) {
      actions.push({
        actionType: "SET_THEME",
        parameters: JSON.stringify({ theme: "cyan", scene: "CYBERPUNK CYAN" }),
      });
    } else if (lower.includes("gold") || lower.includes("amber")) {
      actions.push({
        actionType: "SET_THEME",
        parameters: JSON.stringify({ theme: "gold", scene: "GOLDEN HOUR" }),
      });
    } else if (lower.includes("purple") || lower.includes("violet")) {
      actions.push({
        actionType: "SET_THEME",
        parameters: JSON.stringify({ theme: "purple", scene: "NIGHT GUARD" }),
      });
    }

    if (lower.includes("drone") || lower.includes("patrol")) {
      actions.push({ actionType: "DEPLOY_DRONE", parameters: JSON.stringify({ deviceId: "drone-1" }) });
      logType = "SECURITY";
      logMsg = "Perimeter Drone deployed on patrol trajectory";
      logLevel = "NOTICE";
    }

    if (lower.includes("vacuum") || lower.includes("clean")) {
      actions.push({ actionType: "LAUNCH_VACUUM", parameters: JSON.stringify({ deviceId: "vac-1" }) });
      logType = "SYSTEM";
      logMsg = "Cyber Clean Bot dispatched from dock";
    }

    if (lower.includes("arm security") || lower.includes("lockdown")) {
      actions.push({ actionType: "ARM_SECURITY" });
      logType = "SECURITY";
      logMsg = "Perimeter security armed and smart locks engaged";
      logLevel = "WARNING";
    }

    return {
      actions,
      activityLog: {
        type: logType,
        msg: logMsg,
        level: logLevel,
      },
    };
  }
}

export const judyChatEngine = new JudyChatEngine();
