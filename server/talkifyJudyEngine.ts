import { createRequire } from "module";
import path from "path";

const requireFunc = typeof require !== "undefined" ? require : createRequire(path.join(process.cwd(), "package.json"));
const talkify = requireFunc(path.join(process.cwd(), "talkify-master"));
const { Bot, BotTypes } = talkify;
const { Skill, TrainingDocument, SingleLineMessage } = BotTypes;

export interface TalkifyJudyAction {
  actionType: string;
  parameters?: string;
}

export interface TalkifyJudyResponse {
  reply: string;
  coreState: string;
  executedActions: TalkifyJudyAction[];
  subroutines: string[];
  activityLog?: {
    type: "SYSTEM" | "SECURITY" | "GARAGE" | "VOICE" | "AUTOMATION" | "VISION" | "CLIMATE";
    msg: string;
    level: "INFO" | "NOTICE" | "WARNING" | "ALERT";
  };
  talkifyMeta: {
    matchedTopic?: string;
    skillName?: string;
    contextId: string | number;
    isLockedContext?: boolean;
    confidence?: number;
  };
}

export interface TalkifyStatus {
  engine: string;
  version: string;
  isReady: boolean;
  totalTrainingDocs: number;
  registeredSkills: Array<{
    name: string;
    topic: string | string[] | undefined;
    description: string;
  }>;
  trainedTopics: string[];
  activeContextCount: number;
}

class TalkifyJudyOS {
  private bot: any;
  private isTrained: boolean = false;
  private skillRegistry: Array<{ name: string; topic: any; description: string }> = [];
  private trainingDocs: Array<{ topic: string; text: string }> = [];
  private dynamicContextStore: Map<string | number, any> = new Map();

  constructor() {
    this.bot = new Bot();
    this.initializeSkillsAndTraining();
  }

  private registerSkill(
    name: string,
    topic: string | string[],
    description: string,
    skillFn: (context: any, request: any, response: any, next: () => void) => void,
    confidence?: number
  ) {
    const skill = new Skill(name, topic, skillFn);
    if (confidence !== undefined) {
      this.bot.addSkill(skill, confidence);
    } else {
      this.bot.addSkill(skill);
    }
    this.skillRegistry.push({ name, topic, description });
  }

  private initializeSkillsAndTraining() {
    // 1. Training Documents
    const docs = [
      // Diagnostics & System Scan
      { topic: "system_diagnostics", text: "run diagnostic scan" },
      { topic: "system_diagnostics", text: "diagnostics" },
      { topic: "system_diagnostics", text: "scan system" },
      { topic: "system_diagnostics", text: "check core status" },
      { topic: "system_diagnostics", text: "run full diagnostics" },
      { topic: "system_diagnostics", text: "diagnostics on 12000 nodes" },
      { topic: "system_diagnostics", text: "check system health" },
      { topic: "system_diagnostics", text: "telemetry report" },
      { topic: "system_diagnostics", text: "cpu load and memory status" },

      // Garage Bay Control
      { topic: "garage_open", text: "open garage door" },
      { topic: "garage_open", text: "open the garage bay" },
      { topic: "garage_open", text: "open garage" },
      { topic: "garage_open", text: "open bay 1" },
      { topic: "garage_open", text: "raise garage door" },
      { topic: "garage_close", text: "close garage door" },
      { topic: "garage_close", text: "close the garage bay" },
      { topic: "garage_close", text: "close garage" },
      { topic: "garage_close", text: "shut garage bay" },
      { topic: "garage_close", text: "lock garage door" },

      // EV Fleet & Tesla Model S Plaid
      { topic: "ev_charge_toggle", text: "charge tesla" },
      { topic: "ev_charge_toggle", text: "charge model s" },
      { topic: "ev_charge_toggle", text: "start ev charging" },
      { topic: "ev_charge_toggle", text: "toggle ev charge" },
      { topic: "ev_charge_toggle", text: "stop ev charging" },
      { topic: "ev_charge_toggle", text: "tesla wall connector" },
      { topic: "ev_precondition", text: "precondition cabin" },
      { topic: "ev_precondition", text: "warm up car cabin" },
      { topic: "ev_precondition", text: "cool down model s cabin" },
      { topic: "ev_precondition", text: "precondition tesla" },
      { topic: "ev_telemetry", text: "tesla battery status" },
      { topic: "ev_telemetry", text: "ev range" },
      { topic: "ev_telemetry", text: "model s plaid telemetry" },
      { topic: "ev_telemetry", text: "ev battery level" },

      // Climate & HVAC Control
      { topic: "climate_set", text: "set temperature to 72" },
      { topic: "climate_set", text: "set temp to 68" },
      { topic: "climate_set", text: "set climate to 70 degrees" },
      { topic: "climate_set", text: "adjust thermostat" },
      { topic: "climate_set", text: "make it warmer" },
      { topic: "climate_set", text: "make it cooler" },
      { topic: "climate_set", text: "set ac temperature" },
      { topic: "climate_mode", text: "turn on ac cooling" },
      { topic: "climate_mode", text: "switch hvac to heating" },
      { topic: "climate_mode", text: "set climate to eco mode" },
      { topic: "climate_mode", text: "climate fan max speed" },

      // Lighting Themes & Ambient Scenes
      { topic: "theme_cyan", text: "switch to cyberpunk cyan" },
      { topic: "theme_cyan", text: "set theme to cyan" },
      { topic: "theme_cyan", text: "cyberpunk theme" },
      { topic: "theme_cyan", text: "cyan lighting scene" },
      { topic: "theme_gold", text: "switch to golden hour" },
      { topic: "theme_gold", text: "set theme to gold" },
      { topic: "theme_gold", text: "amber lighting" },
      { topic: "theme_gold", text: "golden hour scene" },
      { topic: "theme_purple", text: "switch to night guard" },
      { topic: "theme_purple", text: "set theme to purple" },
      { topic: "theme_purple", text: "neon violet theme" },
      { topic: "theme_purple", text: "crimson purple lights" },

      // Security & Perimeter
      { topic: "security_arm", text: "arm security" },
      { topic: "security_arm", text: "arm perimeter alarm" },
      { topic: "security_arm", text: "engage smart locks" },
      { topic: "security_arm", text: "lock all residential doors" },
      { topic: "security_arm", text: "activate security perimeter" },
      { topic: "security_disarm", text: "disarm security" },
      { topic: "security_disarm", text: "disarm perimeter alarm" },
      { topic: "security_disarm", text: "unlock smart locks" },
      { topic: "security_disarm", text: "deactivate security" },

      // Drone Fleet Surveillance
      { topic: "drone_patrol", text: "deploy perimeter drone" },
      { topic: "drone_patrol", text: "launch drone" },
      { topic: "drone_patrol", text: "drone patrol" },
      { topic: "drone_patrol", text: "aerial surveillance sweep" },
      { topic: "drone_patrol", text: "send drone to sector alpha" },
      { topic: "drone_recall", text: "recall drone" },
      { topic: "drone_recall", text: "dock perimeter drone" },
      { topic: "drone_recall", text: "land drone" },

      // Robot Vacuum / Cyber Clean Bot
      { topic: "vacuum_dispatch", text: "start vacuum" },
      { topic: "vacuum_dispatch", text: "launch cyber clean bot" },
      { topic: "vacuum_dispatch", text: "clean the floor" },
      { topic: "vacuum_dispatch", text: "sweep living room" },
      { topic: "vacuum_dock", text: "dock clean bot" },
      { topic: "vacuum_dock", text: "send vacuum to charging dock" },
      { topic: "vacuum_dock", text: "stop vacuum cleaning" },

      // Automation Routines
      { topic: "routine_arrival", text: "run arrival sequence" },
      { topic: "routine_arrival", text: "activate arrival sequence" },
      { topic: "routine_arrival", text: "i am home" },
      { topic: "routine_lockdown", text: "execute night lockdown" },
      { topic: "routine_lockdown", text: "activate night lockdown" },
      { topic: "routine_lockdown", text: "good night judy" },
      { topic: "routine_solar", text: "activate solar peak charge routine" },
      { topic: "routine_solar", text: "solar peak charge" },
      { topic: "routine_defense", text: "trigger intruder defense" },
      { topic: "routine_defense", text: "intruder alert" },

      // Weather & Telemetry
      { topic: "weather_query", text: "what is the weather" },
      { topic: "weather_query", text: "weather forecast" },
      { topic: "weather_query", text: "outside temperature" },
      { topic: "weather_query", text: "environmental telemetry" },
      { topic: "weather_query", text: "is it raining outside" },

      // Casual / Identity / Jarvis Persona
      { topic: "greeting", text: "hello" },
      { topic: "greeting", text: "hello judy" },
      { topic: "greeting", text: "hi there" },
      { topic: "greeting", text: "hey judy" },
      { topic: "greeting", text: "good morning" },
      { topic: "greeting", text: "how are you" },
      { topic: "greeting", text: "how is it going" },
      { topic: "identity", text: "who are you" },
      { topic: "identity", text: "what is your name" },
      { topic: "identity", text: "tell me about yourself" },
      { topic: "identity", text: "who created you" },
      { topic: "identity", text: "who is abhi" },
      { topic: "capabilities", text: "what can you do" },
      { topic: "capabilities", text: "what are your capabilities" },
      { topic: "capabilities", text: "help" },
      { topic: "capabilities", text: "show commands" },
      { topic: "capabilities", text: "list skills" },
      { topic: "thanks", text: "thank you" },
      { topic: "thanks", text: "thanks judy" },
      { topic: "thanks", text: "good job" },
    ];

    this.trainingDocs = docs;

    const trainingDocuments = docs.map((d) => new TrainingDocument(d.topic, d.text));

    this.bot.trainAll(trainingDocuments, (err: any) => {
      if (err) {
        console.error("Talkify Judy Bot training error:", err);
      } else {
        this.isTrained = true;
        console.log(`Talkify Judy Engine trained successfully on ${docs.length} documents.`);
      }
    });

    // 2. Define and Attach Skills

    // System Diagnostics Skill
    this.registerSkill(
      "system_diagnostics_skill",
      "system_diagnostics",
      "Performs full quantum diagnostics across 12,000 holographic particle nodes.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Executing full quantum diagnostic scan across 12,000 holographic particle nodes. Core stability 100%, memory and neural weights nominal, Abhi.",
          coreState: "PROCESSING",
          executedActions: [{ actionType: "DIAGNOSTIC_SCAN" }],
          subroutines: [
            "12,000 particle vectors synchronized",
            "FFT audio buffer calibrated",
            "Smart mesh node latency: 0.8ms",
          ],
          activityLog: {
            type: "SYSTEM",
            msg: "Talkify Bot executed full system diagnostic scan",
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "system_diagnostics",
            skillName: "system_diagnostics_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Garage Bay Open Skill
    this.registerSkill(
      "garage_open_skill",
      "garage_open",
      "Opens the residential garage bay doors and arms perimeter radar.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Opening Garage Bay 01. Perimeter motion radar active and optical surveillance aligned.",
          coreState: "IDLE",
          executedActions: [
            {
              actionType: "TOGGLE_GARAGE",
              parameters: JSON.stringify({ state: "OPEN" }),
            },
          ],
          subroutines: [
            "Actuator motor pulse engaged",
            "Optical safety beams clear",
            "Telemetry updated in Quantum Stream",
          ],
          activityLog: {
            type: "GARAGE",
            msg: "Talkify Skill: Garage bay door commanded OPEN",
            level: "WARNING",
          },
          talkifyMeta: {
            matchedTopic: "garage_open",
            skillName: "garage_open_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Garage Bay Close Skill
    this.registerSkill(
      "garage_close_skill",
      "garage_close",
      "Closes and latches garage bay door securely.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Closing and locking Garage Bay 01. Magnetic latch engaged securely, Abhi.",
          coreState: "IDLE",
          executedActions: [
            {
              actionType: "TOGGLE_GARAGE",
              parameters: JSON.stringify({ state: "CLOSED" }),
            },
          ],
          subroutines: [
            "Down-limit sensor verified",
            "Magnetic deadbolt locked",
            "Perimeter telemetry updated",
          ],
          activityLog: {
            type: "GARAGE",
            msg: "Talkify Skill: Garage bay door CLOSED & LOCKED",
            level: "NOTICE",
          },
          talkifyMeta: {
            matchedTopic: "garage_close",
            skillName: "garage_close_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // EV Fleet Charge Skill
    this.registerSkill(
      "ev_charge_skill",
      "ev_charge_toggle",
      "Controls Tesla Model S Plaid charging delivery on Wall Connector.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Toggling Model S Plaid EV charging sequence. High-voltage delivery stream active (11.5 kW delivery rate).",
          coreState: "IDLE",
          executedActions: [{ actionType: "TOGGLE_EV_CHARGE" }],
          subroutines: [
            "Tesla Wall Connector handshake verified",
            "Battery pack thermal management active",
            "310 miles range trajectory projected",
          ],
          activityLog: {
            type: "GARAGE",
            msg: "Talkify Skill: Tesla Model S Plaid EV charging toggled",
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "ev_charge_toggle",
            skillName: "ev_charge_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // EV Cabin Precondition Skill
    this.registerSkill(
      "ev_precondition_skill",
      "ev_precondition",
      "Preconditions Tesla Model S Plaid cabin climate.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Model S Plaid cabin preconditioning activated. Target temperature set to 70°F with HEPA bioweapon defense filtration.",
          coreState: "IDLE",
          executedActions: [
            {
              actionType: "PRECONDITION_CABIN",
              parameters: JSON.stringify({ targetTemp: 70 }),
            },
          ],
          subroutines: [
            "HVAC compressor spun to 4,200 RPM",
            "Cabin air quality sensors initialized",
          ],
          activityLog: {
            type: "GARAGE",
            msg: "Talkify Skill: Model S Plaid cabin preconditioning started",
            level: "NOTICE",
          },
          talkifyMeta: {
            matchedTopic: "ev_precondition",
            skillName: "ev_precondition_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // EV Telemetry Skill
    this.registerSkill(
      "ev_telemetry_skill",
      "ev_telemetry",
      "Reads live Tesla Model S Plaid battery, range and tire pressure telemetry.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Model S Plaid status: 85% state of charge, 310 miles estimated range, TPMS 42 PSI nominal across all 4 tires.",
          coreState: "IDLE",
          executedActions: [],
          subroutines: [
            "CAN bus telemetry poll complete",
            "100 kWh battery pack cell balance 99.8%",
          ],
          activityLog: {
            type: "GARAGE",
            msg: "Talkify Skill: EV Fleet telemetry retrieved",
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "ev_telemetry",
            skillName: "ev_telemetry_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Climate HVAC Set Skill
    this.registerSkill(
      "climate_set_skill",
      "climate_set",
      "Adjusts residential HVAC temperature and climate calibration.",
      (_context, req, res, next) => {
        const text = (req.sentence?.current || "").toLowerCase();
        const match = text.match(/\d+/);
        const temp = match ? parseInt(match[0]) : 71;

        const payload: TalkifyJudyResponse = {
          reply: `Living Room HVAC calibrated to ${temp}°F. Dual-stage compressor adjusting thermal equilibrium.`,
          coreState: "IDLE",
          executedActions: [
            {
              actionType: "SET_TEMP",
              parameters: JSON.stringify({ targetTemp: temp }),
            },
          ],
          subroutines: [
            `Thermostat target setpoint: ${temp}°F`,
            "Thermal damper positions aligned",
            "Air flow velocity: 420 CFM",
          ],
          activityLog: {
            type: "CLIMATE",
            msg: `Talkify Skill: Thermostat set to ${temp}°F`,
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "climate_set",
            skillName: "climate_set_skill",
            contextId: req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Climate Mode Skill
    this.registerSkill(
      "climate_mode_skill",
      "climate_mode",
      "Toggles HVAC operational modes (cooling, heating, eco, fan).",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "HVAC mode switched to optimal climate cycle with automated variable fan speed.",
          coreState: "IDLE",
          executedActions: [
            {
              actionType: "SET_TEMP",
              parameters: JSON.stringify({ targetTemp: 72 }),
            },
          ],
          subroutines: [
            "Inverter compressor mode synchronized",
            "Zone air circulation refreshed",
          ],
          activityLog: {
            type: "CLIMATE",
            msg: "Talkify Skill: Climate operating profile calibrated",
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "climate_mode",
            skillName: "climate_mode_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Theme: Cyberpunk Cyan Skill
    this.registerSkill(
      "theme_cyan_skill",
      "theme_cyan",
      "Switches Judy OS and smart lights to Cyberpunk Cyan neon ambience.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Switching OS UI quantum stream and environmental lighting to Cyberpunk Cyan.",
          coreState: "IDLE",
          executedActions: [
            {
              actionType: "SET_THEME",
              parameters: JSON.stringify({
                theme: "cyan",
                scene: "CYBERPUNK CYAN",
              }),
            },
          ],
          subroutines: [
            "Hologram shader color mapped to 0x00F2FF",
            "Living space Philips Hue mesh color 480nm",
          ],
          activityLog: {
            type: "SYSTEM",
            msg: "Talkify Skill: Activated Cyberpunk Cyan Theme & Lighting",
            level: "NOTICE",
          },
          talkifyMeta: {
            matchedTopic: "theme_cyan",
            skillName: "theme_cyan_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Theme: Golden Hour Skill
    this.registerSkill(
      "theme_gold_skill",
      "theme_gold",
      "Switches Judy OS and smart lights to Golden Hour amber ambience.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Switching OS UI quantum stream and ambient fixtures to Golden Hour Amber (2700K).",
          coreState: "IDLE",
          executedActions: [
            {
              actionType: "SET_THEME",
              parameters: JSON.stringify({
                theme: "gold",
                scene: "GOLDEN HOUR",
              }),
            },
          ],
          subroutines: [
            "Hologram shader color mapped to 0xFFB703",
            "Ambient illumination adjusted to 2700K warm gold",
          ],
          activityLog: {
            type: "SYSTEM",
            msg: "Talkify Skill: Activated Golden Hour Theme & Lighting",
            level: "NOTICE",
          },
          talkifyMeta: {
            matchedTopic: "theme_gold",
            skillName: "theme_gold_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Theme: Night Guard Purple Skill
    this.registerSkill(
      "theme_purple_skill",
      "theme_purple",
      "Switches Judy OS and smart lights to Night Guard Violet ambience.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Engaging Night Guard Violet theme. Luminescence reduced for minimal ocular fatigue.",
          coreState: "IDLE",
          executedActions: [
            {
              actionType: "SET_THEME",
              parameters: JSON.stringify({
                theme: "purple",
                scene: "NIGHT GUARD",
              }),
            },
          ],
          subroutines: [
            "Hologram shader color mapped to 0xA855F7",
            "Low-profile perimeter lighting engaged",
          ],
          activityLog: {
            type: "SYSTEM",
            msg: "Talkify Skill: Activated Night Guard Violet Theme",
            level: "NOTICE",
          },
          talkifyMeta: {
            matchedTopic: "theme_purple",
            skillName: "theme_purple_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Security Arm Skill
    this.registerSkill(
      "security_arm_skill",
      "security_arm",
      "Arms perimeter defense grid, magnetic smart locks and radar.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Engaged Entry Smart Locks across all residential portals. Perimeter motion radar armed, Abhi.",
          coreState: "IDLE",
          executedActions: [{ actionType: "ARM_SECURITY" }],
          subroutines: [
            "Front door smart lock: ENGAGED",
            "Balcony & patio sensors: ARMED",
            "Motion infrared sweep: ACTIVE",
          ],
          activityLog: {
            type: "SECURITY",
            msg: "Talkify Skill: Perimeter security armed and smart locks engaged",
            level: "NOTICE",
          },
          talkifyMeta: {
            matchedTopic: "security_arm",
            skillName: "security_arm_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Security Disarm Skill
    this.registerSkill(
      "security_disarm_skill",
      "security_disarm",
      "Disarms perimeter defense grid and unlocks entry points.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Perimeter security system disarmed. Entry points unlocked for recognized commander.",
          coreState: "IDLE",
          executedActions: [{ actionType: "DISARM_SECURITY" }],
          subroutines: [
            "Perimeter motion tripwire disarmed",
            "Smart locks unlocked",
          ],
          activityLog: {
            type: "SECURITY",
            msg: "Talkify Skill: Perimeter security disarmed",
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "security_disarm",
            skillName: "security_disarm_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Drone Patrol Skill
    this.registerSkill(
      "drone_patrol_skill",
      "drone_patrol",
      "Dispatches perimeter surveillance drone on autonomous aerial patrol.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Deploying Perimeter Drone 01 from roof charging pad. Initiating waypoint patrol of Sectors Alpha & Bravo.",
          coreState: "PROCESSING",
          executedActions: [
            {
              actionType: "DEPLOY_DRONE",
              parameters: JSON.stringify({ deviceId: "drone-1" }),
            },
          ],
          subroutines: [
            "Rotors spun to flight velocity",
            "LiDAR 3D point cloud stream opened",
            "Altitude locked at 45 meters",
          ],
          activityLog: {
            type: "SECURITY",
            msg: "Talkify Skill: Perimeter Drone deployed on aerial surveillance",
            level: "NOTICE",
          },
          talkifyMeta: {
            matchedTopic: "drone_patrol",
            skillName: "drone_patrol_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Drone Recall Skill
    this.registerSkill(
      "drone_recall_skill",
      "drone_recall",
      "Recalls perimeter drone to docking pad.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Perimeter drone returning to docking station. Autonomous landing alignment confirmed.",
          coreState: "IDLE",
          executedActions: [],
          subroutines: ["Landing trajectory locked", "Wireless induction charging pad ready"],
          activityLog: {
            type: "SECURITY",
            msg: "Talkify Skill: Drone returning to dock",
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "drone_recall",
            skillName: "drone_recall_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Robot Vacuum Dispatch Skill
    this.registerSkill(
      "vacuum_dispatch_skill",
      "vacuum_dispatch",
      "Dispatches Cyber Clean Bot for residential floor sweep.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Cyber Clean Bot unlatched from charging dock. Commencing ultrasonic vacuum sweep across primary living zones.",
          coreState: "IDLE",
          executedActions: [
            {
              actionType: "LAUNCH_VACUUM",
              parameters: JSON.stringify({ deviceId: "vac-1" }),
            },
          ],
          subroutines: [
            "SLAM navigation map loaded",
            "HEPA filtration motor active",
          ],
          activityLog: {
            type: "SYSTEM",
            msg: "Talkify Skill: Cyber Clean Bot dispatched",
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "vacuum_dispatch",
            skillName: "vacuum_dispatch_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Robot Vacuum Dock Skill
    this.registerSkill(
      "vacuum_dock_skill",
      "vacuum_dock",
      "Docks Cyber Clean Bot in charging bay.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Cyber Clean Bot returning to charging dock. Debris canister cycle complete.",
          coreState: "IDLE",
          executedActions: [],
          subroutines: ["Docking beacon acquired", "Recharging cycle initiated"],
          activityLog: {
            type: "SYSTEM",
            msg: "Talkify Skill: Clean Bot returned to dock",
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "vacuum_dock",
            skillName: "vacuum_dock_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Automation Routine Arrival Skill
    this.registerSkill(
      "routine_arrival_skill",
      "routine_arrival",
      "Executes the Arrival Sequence automation routine.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Welcome home, Abhi! Executing Arrival Sequence: Opening garage, setting climate to 71°F, unlocking entry, and engaging Golden Hour ambience.",
          coreState: "IDLE",
          executedActions: [
            { actionType: "TOGGLE_GARAGE", parameters: JSON.stringify({ state: "OPEN" }) },
            { actionType: "SET_TEMP", parameters: JSON.stringify({ targetTemp: 71 }) },
            { actionType: "SET_THEME", parameters: JSON.stringify({ theme: "gold", scene: "GOLDEN HOUR" }) },
          ],
          subroutines: [
            "Arrival routine pipeline executed (4 steps)",
            "All sub-nodes synchronized",
          ],
          activityLog: {
            type: "AUTOMATION",
            msg: "Talkify Skill: Routine [Arrival Sequence] triggered",
            level: "NOTICE",
          },
          talkifyMeta: {
            matchedTopic: "routine_arrival",
            skillName: "routine_arrival_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Automation Routine Lockdown Skill
    this.registerSkill(
      "routine_lockdown_skill",
      "routine_lockdown",
      "Executes Night Lockdown routine.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Good night, Abhi. Engaging Night Lockdown: Closing garage, arming perimeter radar, latching deadbolts, and setting Night Guard lighting.",
          coreState: "IDLE",
          executedActions: [
            { actionType: "TOGGLE_GARAGE", parameters: JSON.stringify({ state: "CLOSED" }) },
            { actionType: "ARM_SECURITY" },
            { actionType: "SET_THEME", parameters: JSON.stringify({ theme: "purple", scene: "NIGHT GUARD" }) },
          ],
          subroutines: [
            "Night Lockdown routine pipeline completed",
            "Residential perimeter secured",
          ],
          activityLog: {
            type: "AUTOMATION",
            msg: "Talkify Skill: Routine [Night Lockdown] executed",
            level: "NOTICE",
          },
          talkifyMeta: {
            matchedTopic: "routine_lockdown",
            skillName: "routine_lockdown_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Weather Query Skill
    this.registerSkill(
      "weather_query_skill",
      "weather_query",
      "Provides live meteorological telemetry and solar forecast.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Atmospheric telemetry: 72°F, relative humidity 48%, UV index 6.5, clear sky conditions. Solar array generating 8.4 kW peak output.",
          coreState: "IDLE",
          executedActions: [],
          subroutines: [
            "Open-Meteo satellite feed synced",
            "Solar radiation sensor telemetry nominal",
          ],
          activityLog: {
            type: "CLIMATE",
            msg: "Talkify Skill: Weather telemetry reported",
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "weather_query",
            skillName: "weather_query_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Greeting Skill
    this.registerSkill(
      "greeting_skill",
      "greeting",
      "Greets user in Jarvis persona.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Greetings, Abhi! Quantum Core v4.0 is operating at peak efficiency. All smart home systems and fleet nodes stand ready for your instruction.",
          coreState: "IDLE",
          executedActions: [],
          subroutines: ["Quantum state ready", "Audio recognition active"],
          activityLog: {
            type: "VOICE",
            msg: "Talkify Skill: User greeted with Quantum Core status",
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "greeting",
            skillName: "greeting_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Identity / Creator Skill
    this.registerSkill(
      "identity_skill",
      "identity",
      "Identifies JUDY AI OS and acknowledges creator Abhi.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "I am JUDY AI OS, your high-performance quantum operating system and home command intelligence, engineered by Abhi. I manage your climate, security, EV fleet, drones, and ambient environment.",
          coreState: "IDLE",
          executedActions: [],
          subroutines: ["Core identity verified", "Commander Abhi authorized Level 1"],
          activityLog: {
            type: "SYSTEM",
            msg: "Talkify Skill: Identity profile delivered",
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "identity",
            skillName: "identity_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Capabilities & Help Skill
    this.registerSkill(
      "capabilities_skill",
      "capabilities",
      "Lists Talkify skills and system capabilities.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "I am equipped with Talkify NLP skills: Quantum diagnostics, garage & Tesla EV controls, HVAC climate calibration, lighting scenes (Cyan/Gold/Purple), perimeter drone patrol, robot vacuum sweep, and full automated routines.",
          coreState: "IDLE",
          executedActions: [],
          subroutines: [
            "14 core skills active in Talkify Bot registry",
            "Multi-turn context store operational",
          ],
          activityLog: {
            type: "SYSTEM",
            msg: "Talkify Skill: Capability & skill list displayed",
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "capabilities",
            skillName: "capabilities_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Thanks Skill
    this.registerSkill(
      "thanks_skill",
      "thanks",
      "Replies gracefully to gratitude.",
      (_context, _req, res, next) => {
        const payload: TalkifyJudyResponse = {
          reply: "Always at your service, Abhi. Let me know if you require any further environmental or tactical adjustments.",
          coreState: "IDLE",
          executedActions: [],
          subroutines: ["Standby mode active"],
          activityLog: {
            type: "VOICE",
            msg: "Talkify Skill: Gratitude acknowledged",
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "thanks",
            skillName: "thanks_skill",
            contextId: _req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );

    // Undefined / Fallback Skill (called when confidence is 0 or no topic matches)
    const fallbackSkill = new Skill(
      "talkify_fallback_skill",
      undefined,
      (context: any, req: any, res: any, next: () => void) => {
        const prompt = req.message?.content || "";
        const payload: TalkifyJudyResponse = {
          reply: `Talkify NLP evaluated: "${prompt}". Command acknowledged, Abhi. Quantum subroutines executed.`,
          coreState: "IDLE",
          executedActions: [],
          subroutines: [
            "Talkify topic classification: General NLP Stream",
            "Local quantum mesh instructions verified",
          ],
          activityLog: {
            type: "VOICE",
            msg: `Talkify NLP Fallback processed: "${prompt}"`,
            level: "INFO",
          },
          talkifyMeta: {
            matchedTopic: "undefined",
            skillName: "talkify_fallback_skill",
            contextId: req.id,
          },
        };
        res.message = new SingleLineMessage(JSON.stringify(payload));
        next();
      }
    );
    this.bot.addSkill(fallbackSkill);
    this.skillRegistry.push({
      name: "talkify_fallback_skill",
      topic: "undefined",
      description: "Handles unstructured or open-domain prompts.",
    });
  }

  public resolveCommand(
    contextId: string | number,
    prompt: string,
    callback: (err: any, result: TalkifyJudyResponse) => void
  ) {
    this.bot.resolve(contextId, prompt, (err: any, messages: any) => {
      if (err) {
        return callback(err, {
          reply: "Talkify resolution encountered an error. Quantum mesh fallback active.",
          coreState: "IDLE",
          executedActions: [],
          subroutines: ["Error logged in Talkify subsystem"],
          talkifyMeta: {
            contextId,
            skillName: "error",
          },
        });
      }

      if (messages && messages.length > 0) {
        const rawContent = messages[0].content;
        try {
          const parsed = JSON.parse(rawContent);
          return callback(null, parsed);
        } catch {
          return callback(null, {
            reply: rawContent,
            coreState: "IDLE",
            executedActions: [],
            subroutines: ["Talkify text message parsed"],
            talkifyMeta: {
              contextId,
              skillName: "text_response",
            },
          });
        }
      }

      return callback(null, {
        reply: "Command processed by Talkify engine.",
        coreState: "IDLE",
        executedActions: [],
        subroutines: ["Direct execution complete"],
        talkifyMeta: { contextId },
      });
    });
  }

  public trainCustomDocument(topic: string, text: string, callback?: (err: any) => void) {
    this.trainingDocs.push({ topic, text });
    this.bot.train(topic, text, (err: any) => {
      if (callback) callback(err);
    });
  }

  public getStatus(): TalkifyStatus {
    const topicsSet = new Set<string>();
    for (const d of this.trainingDocs) {
      topicsSet.add(d.topic);
    }

    return {
      engine: "Talkify NLP v2.2.0 (Integrated Judy Quantum Stream)",
      version: "2.2.0",
      isReady: this.isTrained,
      totalTrainingDocs: this.trainingDocs.length,
      registeredSkills: this.skillRegistry,
      trainedTopics: Array.from(topicsSet),
      activeContextCount: this.dynamicContextStore.size,
    };
  }

  public resetContext(contextId?: string | number) {
    if (contextId) {
      this.dynamicContextStore.delete(contextId);
    } else {
      this.dynamicContextStore.clear();
    }
  }
}

export const talkifyJudyOS = new TalkifyJudyOS();
