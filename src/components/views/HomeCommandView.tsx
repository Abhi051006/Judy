import React, { useEffect, useRef, useState } from "react";
import { ClimateState, LightingState, EnergyState, ThemeType, WeatherTelemetry } from "../../types";
import { audioSynth } from "../../utils/audioSynth";

interface HomeCommandViewProps {
  climate: ClimateState;
  setClimate: React.Dispatch<React.SetStateAction<ClimateState>>;
  lighting: LightingState;
  setLighting: React.Dispatch<React.SetStateAction<LightingState>>;
  energy: EnergyState;
  onActivateScene: (sceneName: string, themeColor: ThemeType) => void;
  onAdjustTemp: (delta: number) => void;
  weather?: WeatherTelemetry | null;
  onSyncLocationWeather?: () => void;
}

export const HomeCommandView: React.FC<HomeCommandViewProps> = ({
  climate,
  setClimate,
  lighting,
  setLighting,
  energy,
  onActivateScene,
  onAdjustTemp,
  weather,
  onSyncLocationWeather,
}) => {
  const powerCanvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedRoom, setSelectedRoom] = useState<string>("living");

  // Power Flow Waveform Canvas
  useEffect(() => {
    const canvas = powerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    const draw = () => {
      animId = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const w = canvas.width;
      const h = canvas.height;

      // Grid background lines
      ctx.strokeStyle = "rgba(255,255,255,0.04)";
      ctx.lineWidth = 1;
      for (let y = 10; y < h; y += 20) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Solar Production Wave (Emerald)
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 0; x < w; x += 6) {
        const y = h / 2 - 10 - Math.sin(Date.now() * 0.0025 + x * 0.035) * (energy.solarOutputKw * 2.8);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // House Consumption Load Wave (Amber)
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x < w; x += 6) {
        const y = h / 2 + 15 - Math.cos(Date.now() * 0.003 + x * 0.04) * (energy.houseDemandKw * 4.5);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    draw();
    return () => cancelAnimationFrame(animId);
  }, [energy.solarOutputKw, energy.houseDemandKw]);

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header with Weather Integration */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end border-b border-white/10 pb-3 gap-2">
        <div>
          <h1 className="font-headline font-extrabold text-2xl text-[#e2e2e8]">
            Smart Home Command
          </h1>
          <p className="font-mono text-xs text-[var(--theme-primary)] tracking-widest mt-0.5">
            CLIMATE CONTROL // AMBIENT LIGHTING // SOLAR ENERGY GRID
          </p>
        </div>

        {/* Live Weather Widget */}
        <div className="flex items-center gap-3 bg-white/5 border border-white/10 px-3 py-1.5 rounded-xl font-mono text-xs">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[var(--theme-primary)] text-lg">
              {weather?.condition?.includes("RAIN") ? "rainy" : weather?.condition?.includes("CLOUDY") ? "cloud" : "wb_sunny"}
            </span>
            <div>
              <div className="font-bold text-[#e2e2e8]">
                {weather ? `${weather.temperatureF}°F` : "72°F"} • {weather?.condition || "CLEAR"}
              </div>
              <div className="text-[10px] text-[#849396]">
                HUM: {weather?.humidity || 48}% • WIND: {weather?.windSpeedMph || 8} MPH
              </div>
            </div>
          </div>

          {onSyncLocationWeather && (
            <button
              onClick={() => {
                audioSynth.playClick();
                onSyncLocationWeather();
              }}
              title="Sync Live GPS Weather"
              className="p-1 rounded bg-white/5 hover:bg-[var(--theme-primary)]/20 text-[#849396] hover:text-[var(--theme-primary)] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">my_location</span>
            </button>
          )}
        </div>
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 flex-1">
        {/* Card 1: HVAC Climate Control (Col 4) */}
        <div className="lg:col-span-4 glass-panel rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-headline font-bold text-base text-[#e2e2e8] flex items-center gap-2">
                <span className="material-symbols-outlined text-[var(--theme-primary)]">
                  thermostat
                </span>
                HVAC CLIMATE
              </h2>
              <span className="font-mono text-xs text-[var(--theme-primary)] px-2 py-0.5 bg-[var(--theme-primary)]/10 border border-[var(--theme-primary)]/20 rounded">
                {climate.mode}
              </span>
            </div>

            {/* Circular Dial Display */}
            <div className="flex flex-col items-center justify-center my-4 py-4 bg-black/40 rounded-xl border border-white/5 relative">
              <div className="w-36 h-36 rounded-full border-4 border-dashed border-[var(--theme-primary)]/40 flex flex-col items-center justify-center relative">
                <span className="font-headline font-extrabold text-4xl text-[#e2e2e8]">
                  {climate.targetTemp}°
                </span>
                <span className="font-mono text-[10px] text-[#849396] mt-1">
                  CURRENT: {climate.currentTemp}°F
                </span>
              </div>

              {/* Temperature Adjust Buttons */}
              <div className="flex gap-4 mt-4">
                <button
                  onClick={() => onAdjustTemp(-1)}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center border border-white/10 text-lg font-bold transition-all cursor-pointer"
                >
                  -
                </button>
                <button
                  onClick={() => onAdjustTemp(1)}
                  className="w-10 h-10 rounded-full bg-[var(--theme-primary)] text-[#332200] flex items-center justify-center font-bold text-lg shadow-lg hover:opacity-90 transition-all cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            {/* Mode Selectors */}
            <div className="grid grid-cols-4 gap-1.5 mt-2 font-mono text-[10px]">
              {(["COOLING", "HEATING", "ECO", "AUTO"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => {
                    audioSynth.playClick();
                    setClimate((prev) => ({ ...prev, mode }));
                  }}
                  className={`py-1.5 rounded border text-center font-bold transition-all cursor-pointer ${
                    climate.mode === mode
                      ? "bg-[var(--theme-primary)] text-[#332200] border-[var(--theme-primary)]"
                      : "bg-white/5 text-[#849396] border-white/10 hover:bg-white/10"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/10 font-mono text-xs text-[#849396]">
            <div>HUMIDITY: {climate.humidity}%</div>
            <div className="text-right">FAN: {climate.fanSpeed}</div>
          </div>
        </div>

        {/* Card 2: Lighting Scenes & Dimmers (Col 4) */}
        <div className="lg:col-span-4 glass-panel rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-headline font-bold text-base text-[#e2e2e8] flex items-center gap-2">
                <span className="material-symbols-outlined text-[var(--theme-primary)]">
                  lightbulb
                </span>
                LIGHTING SCENES
              </h2>
              <span className="font-mono text-xs text-amber-400">
                {lighting.activeScene}
              </span>
            </div>

            {/* Scene Presets */}
            <div className="grid grid-cols-2 gap-2.5 mb-4">
              {lighting.scenes.map((scene) => (
                <button
                  key={scene.id}
                  onClick={() => onActivateScene(scene.name, scene.theme)}
                  className={`p-3 rounded-lg border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    lighting.activeScene === scene.name
                      ? "border-[var(--theme-primary)] bg-[var(--theme-primary)]/10 ring-1 ring-[var(--theme-primary)]"
                      : "border-white/10 bg-white/5 hover:bg-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-headline font-bold text-xs text-[#e2e2e8]">
                      {scene.name}
                    </span>
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: scene.accentColor }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-[#849396]">
                    {scene.subtitle}
                  </span>
                </button>
              ))}
            </div>

            {/* Room Zone Dimmers */}
            <div className="space-y-3 pt-2">
              <div className="space-y-1">
                <div className="flex justify-between font-mono text-xs text-[#849396]">
                  <span>LIVING ROOM</span>
                  <span>{lighting.livingRoomBrightness}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={lighting.livingRoomBrightness}
                  onChange={(e) =>
                    setLighting((prev) => ({
                      ...prev,
                      livingRoomBrightness: parseInt(e.target.value),
                    }))
                  }
                  className="w-full accent-[var(--theme-primary)] cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between font-mono text-xs text-[#849396]">
                  <span>GARAGE & PERIMETER</span>
                  <span>{lighting.garageBayBrightness}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={lighting.garageBayBrightness}
                  onChange={(e) =>
                    setLighting((prev) => ({
                      ...prev,
                      garageBayBrightness: parseInt(e.target.value),
                    }))
                  }
                  className="w-full accent-[var(--theme-primary)] cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="font-mono text-[10px] text-[#849396] pt-3 border-t border-white/10 flex justify-between">
            <span>CIRCUIT: 120V SMART DALI</span>
            <span>LOAD: 140 WATTS</span>
          </div>
        </div>

        {/* Card 3: Solar & Power Storage Matrix (Col 4) */}
        <div className="lg:col-span-4 glass-panel rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-headline font-bold text-base text-[#e2e2e8] flex items-center gap-2">
                <span className="material-symbols-outlined text-[var(--theme-primary)]">
                  solar_power
                </span>
                SOLAR POWER GRID
              </h2>
              <span className="font-mono text-xs text-emerald-400 font-bold">
                NET POSITIVE
              </span>
            </div>

            {/* Power Metrics */}
            <div className="grid grid-cols-2 gap-3 mb-4 font-mono text-xs">
              <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-lg">
                <div className="text-[10px] text-emerald-400">SOLAR OUTPUT</div>
                <div className="text-xl font-bold text-[#e2e2e8] mt-0.5">
                  {energy.solarOutputKw} kW
                </div>
                <div className="text-[9px] text-[#849396]">32 Panels Nominal</div>
              </div>

              <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-lg">
                <div className="text-[10px] text-amber-400">HOUSE LOAD</div>
                <div className="text-xl font-bold text-[#e2e2e8] mt-0.5">
                  {energy.houseDemandKw} kW
                </div>
                <div className="text-[9px] text-[#849396]">HVAC + Base Array</div>
              </div>
            </div>

            {/* Power Flow Waveform Graph */}
            <div className="bg-black/50 border border-white/10 rounded-lg p-2 relative my-2">
              <canvas
                ref={powerCanvasRef}
                width={280}
                height={80}
                className="w-full h-20 block"
              />
              <div className="flex justify-between font-mono text-[9px] text-[#849396] px-1 mt-1">
                <span className="text-emerald-400">• SOLAR GEN</span>
                <span className="text-amber-400">• HOME DEMAND</span>
                <span className="text-cyan-400">• GRID FEED +6.2 kW</span>
              </div>
            </div>
          </div>

          {/* Battery Storage Gauge */}
          <div className="pt-3 border-t border-white/10">
            <div className="flex justify-between font-mono text-xs text-[#849396] mb-1">
              <span>POWERWALL STORAGE</span>
              <span className="text-emerald-400 font-bold">
                {energy.batteryStoragePct}% ({energy.batteryCapacityKwh} kWh)
              </span>
            </div>
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
              <div
                className="bg-emerald-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${energy.batteryStoragePct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
