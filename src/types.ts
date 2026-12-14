export type CoreState = 'IDLE' | 'LISTENING' | 'PROCESSING' | 'ALERT';

export type ViewType = 'JUDY' | 'HOME' | 'DEVICES' | 'GARAGE' | 'AUTOMATIONS' | 'ACTIVITY' | 'SETTINGS';

export type ThemeType = 'gold' | 'cyan' | 'purple';

export type LlmProvider = 'openai' | 'gemini' | 'talkify';

export interface AiEngineStatus {
  hasOpenAiKey: boolean;
  hasGeminiKey: boolean;
  defaultProvider: "openai" | "gemini" | "offline_fallback";
  availableModels: {
    openai: string[];
    gemini: string[];
  };
}

export interface TalkifyMeta {
  matchedTopic?: string;
  skillName?: string;
  contextId?: string | number;
  isLockedContext?: boolean;
  confidence?: number;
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

export interface ChatMessage {
  id: string;
  sender: 'user' | 'judy';
  text: string;
  timestamp: string;
  actionExecuted?: string;
  subroutines?: string[];
  visionData?: VisionScanResult;
  talkifyMeta?: TalkifyMeta;
  modelUsed?: string;
  providerUsed?: "openai" | "gemini" | "offline_fallback";
  llmProvider?: LlmProvider;
}

export interface ActivityLog {
  id: string | number;
  type: 'SYSTEM' | 'SECURITY' | 'GARAGE' | 'VOICE' | 'AUTOMATION' | 'CLIMATE' | 'VISION';
  msg: string;
  time: string;
  level: 'INFO' | 'NOTICE' | 'WARNING' | 'ALERT';
}

export interface SmartDevice {
  id: string;
  name: string;
  category: string;
  icon: string;
  status: string;
  stateText: string;
  isToggleable: boolean;
  isActive: boolean;
  isOnline?: boolean;
  battery?: number;
  speedLevel?: number;
  customData?: Record<string, any>;
}

export interface AutomationRoutine {
  id: string;
  title: string;
  trigger: string;
  icon: string;
  enabled: boolean;
  steps: string[];
}

export interface ClimateState {
  currentTemp: number;
  targetTemp: number;
  humidity: number;
  fanSpeed: string;
  mode: 'COOLING' | 'HEATING' | 'ECO' | 'AUTO';
  ecoMode?: boolean;
}

export interface GarageEvState {
  doorOpen: boolean;
  doorPosition: number; // 0 to 100
  isCharging: boolean;
  batteryPct: number;
  chargeRateKw: number;
  rangeMiles: number;
  timeToFullMin: number;
  chargeLimitPct?: number;
  amperage?: number;
  sentryMode?: boolean;
  cabinTempTarget?: number;
  frunkOpen?: boolean;
  trunkOpen?: boolean;
  tirePressure: {
    fl: number;
    fr: number;
    rl: number;
    rr: number;
  };
  tireTemp?: {
    fl: number;
    fr: number;
    rl: number;
    rr: number;
  };
}

export interface LightingState {
  activeScene: string;
  livingRoomBrightness: number;
  kitchenBrightness?: number;
  bedroomBrightness?: number;
  garageBayBrightness: number;
  exteriorFloodlights?: number;
  scenes: {
    id: string;
    name: string;
    theme: ThemeType;
    subtitle: string;
    accentColor: string;
  }[];
}

export interface EnergyState {
  solarOutputKw: number;
  houseDemandKw: number;
  batteryStoragePct: number;
  batteryCapacityKwh: number;
  gridExportKw?: number;
}

export interface DetectedObject {
  label: string;
  confidence: number;
  location: string;
}

export interface VisionScanResult {
  spokenSummary: string;
  detailedDescription: string;
  threatLevel: 'NOMINAL' | 'LOW' | 'ELEVATED' | 'CRITICAL';
  detectedObjects: DetectedObject[];
  suggestedActions: string[];
  imageUrl?: string;
  timestamp?: string;
}

export interface WeatherTelemetry {
  latitude: number;
  longitude: number;
  temperatureF: number;
  apparentTempF: number;
  humidity: number;
  windSpeedMph: number;
  pressureHpa: number;
  weatherCode: number;
  condition: string;
  uvIndex: number;
  tempMaxF: number;
  tempMinF: number;
  sunrise: string;
  sunset: string;
  source: string;
  locationName?: string;
}

export interface SystemPermissions {
  camera: 'granted' | 'denied' | 'prompt' | 'unsupported';
  microphone: 'granted' | 'denied' | 'prompt' | 'unsupported';
  geolocation: 'granted' | 'denied' | 'prompt' | 'unsupported';
  speech: 'available' | 'unavailable';
}

export interface DroneTelemetry {
  status: 'STANDBY' | 'PATROLLING' | 'ENGAGING' | 'RTB';
  batteryPct: number;
  altitudeMeters: number;
  speedMps: number;
  currentSector: string;
  signalStrengthPct: number;
}
