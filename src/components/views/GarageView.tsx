import React, { useState } from "react";
import { GarageEvState } from "../../types";
import { audioSynth } from "../../utils/audioSynth";

interface GarageViewProps {
  garageState: GarageEvState;
  onToggleDoor: () => void;
  onToggleCharge: () => void;
  onPreconditionCabin: () => void;
}

export const GarageView: React.FC<GarageViewProps> = ({
  garageState,
  onToggleDoor,
  onToggleCharge,
  onPreconditionCabin,
}) => {
  const [chargeLimit, setChargeLimit] = useState<number>(garageState.chargeLimitPct || 90);
  const [amperage, setAmperage] = useState<number>(garageState.amperage || 48);
  const [sentryActive, setSentryActive] = useState<boolean>(garageState.sentryMode ?? true);
  const [frunkOpen, setFrunkOpen] = useState<boolean>(garageState.frunkOpen || false);
  const [trunkOpen, setTrunkOpen] = useState<boolean>(garageState.trunkOpen || false);
  const [cabinPreconditioning, setCabinPreconditioning] = useState<boolean>(false);

  const handleToggleSentry = () => {
    audioSynth.playClick();
    setSentryActive((prev) => !prev);
  };

  const handleToggleFrunk = () => {
    audioSynth.playPulse();
    setFrunkOpen((prev) => !prev);
  };

  const handleToggleTrunk = () => {
    audioSynth.playPulse();
    setTrunkOpen((prev) => !prev);
  };

  const handleTriggerPrecondition = () => {
    setCabinPreconditioning(true);
    audioSynth.playChime();
    onPreconditionCabin();
    setTimeout(() => setCabinPreconditioning(false), 3000);
  };

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex justify-between items-end border-b border-white/10 pb-3">
        <div>
          <h1 className="font-headline font-extrabold text-2xl text-[#e2e2e8]">
            Garage & EV Command
          </h1>
          <p className="font-mono text-xs text-[var(--theme-primary)] tracking-widest mt-0.5">
            BAY DOOR TELEMETRY // TESLA MODEL S PLAID // WALL CONNECTOR
          </p>
        </div>
        <div className="font-mono text-xs text-[#849396]">
          BAY_01:{" "}
          <span
            className={`font-bold ${
              garageState.doorOpen ? "text-amber-400" : "text-emerald-400"
            }`}
          >
            {garageState.doorOpen ? "OPEN & ACTIVE" : "SECURE"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1">
        {/* Garage Bay Door Controller (Col 5) */}
        <div className="lg:col-span-5 glass-panel rounded-xl p-5 flex flex-col justify-between min-h-[380px]">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-headline font-bold text-base text-[#e2e2e8] flex items-center gap-2">
                <span className="material-symbols-outlined text-[var(--theme-primary)]">
                  garage_home
                </span>
                MAIN BAY DOOR
              </h2>
              <span
                className={`font-mono text-xs px-2 py-0.5 rounded border ${
                  garageState.doorOpen
                    ? "text-rose-400 bg-rose-500/10 border-rose-500/20"
                    : "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                }`}
              >
                {garageState.doorOpen ? "OPEN & MONITORING" : "CLOSED & LOCKED"}
              </span>
            </div>

            {/* Animated Door Visualizer */}
            <div className="bg-black/60 border border-white/10 rounded-lg p-6 flex flex-col items-center justify-center my-4 relative overflow-hidden">
              <div
                className="w-full border-2 border-[var(--theme-primary)]/40 rounded flex items-center justify-center bg-[var(--theme-primary)]/5 transition-all duration-700 relative"
                style={{ height: garageState.doorOpen ? "28px" : "130px" }}
              >
                <span className="material-symbols-outlined text-6xl text-[var(--theme-primary)]">
                  garage_home
                </span>
              </div>
              <div className="font-mono text-xs text-[#e2e2e8] mt-3 font-bold">
                POSITION: {garageState.doorOpen ? "100% (FULLY OPEN)" : "0% (FULLY CLOSED)"}
              </div>
              <div className="font-mono text-[10px] text-[#849396] mt-0.5">
                MOTOR: 24V DC SERVO • CURRENT: 0.2A
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <button
              onClick={() => {
                audioSynth.playPulse();
                onToggleDoor();
              }}
              className="w-full py-3 bg-[var(--theme-primary)] text-[#332200] font-headline font-bold text-sm rounded shadow-lg hover:opacity-90 transition-all cursor-pointer"
            >
              {garageState.doorOpen ? "CLOSE BAY DOOR" : "TRIGGER BAY DOOR OPEN"}
            </button>
            <div className="flex justify-between font-mono text-[10px] text-[#849396] px-1">
              <span>OBSTACLE SENSOR: CLEAR</span>
              <span>LOCK: {garageState.doorOpen ? "DISENGAGED" : "ENGAGED"}</span>
            </div>
          </div>
        </div>

        {/* Vehicle Telemetry: Model S Plaid (Col 7) */}
        <div className="lg:col-span-7 glass-panel rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[var(--theme-primary)]">
                  directions_car
                </span>
                <h2 className="font-headline font-bold text-base text-[#e2e2e8]">
                  TESLA MODEL S PLAID // ABHI-FLEET-01
                </h2>
              </div>
              <span className="font-mono text-xs text-emerald-400 font-bold">
                CONNECTED
              </span>
            </div>

            {/* EV Battery & Range Big Metrics */}
            <div className="grid grid-cols-3 gap-3 mb-4 font-mono text-xs text-center">
              <div className="bg-white/5 p-3 rounded-lg border border-white/5">
                <div className="text-[10px] text-[#849396]">BATTERY LEVEL</div>
                <div className="text-2xl font-bold text-emerald-400 mt-1">
                  {garageState.batteryPct}%
                </div>
                <div className="text-[9px] text-[#849396]">100 kWh Pack</div>
              </div>

              <div className="bg-white/5 p-3 rounded-lg border border-white/5">
                <div className="text-[10px] text-[#849396]">EST. RANGE</div>
                <div className="text-2xl font-bold text-[#e2e2e8] mt-1">
                  {garageState.rangeMiles} MI
                </div>
                <div className="text-[9px] text-[#849396]">Rated Efficiency</div>
              </div>

              <div className="bg-white/5 p-3 rounded-lg border border-white/5">
                <div className="text-[10px] text-[#849396]">CHARGE RATE</div>
                <div className="text-2xl font-bold text-[var(--theme-primary)] mt-1">
                  {garageState.isCharging ? `${garageState.chargeRateKw} kW` : "0 kW"}
                </div>
                <div className="text-[9px] text-[#849396]">
                  {garageState.isCharging ? `${amperage}A @ 240V` : "PAUSED"}
                </div>
              </div>
            </div>

            {/* Remote Controls: Frunk, Trunk, Sentry, Precondition */}
            <div className="grid grid-cols-4 gap-2 mb-4 font-mono text-xs">
              <button
                onClick={handleToggleFrunk}
                className={`p-2.5 rounded-lg border text-center font-bold transition-all cursor-pointer ${
                  frunkOpen
                    ? "bg-[var(--theme-primary)] text-[#332200] border-[var(--theme-primary)]"
                    : "bg-white/5 text-[#e2e2e8] border-white/10 hover:bg-white/10"
                }`}
              >
                <span className="material-symbols-outlined block text-lg mb-1">
                  front_hand
                </span>
                {frunkOpen ? "FRUNK: OPEN" : "FRUNK"}
              </button>

              <button
                onClick={handleToggleTrunk}
                className={`p-2.5 rounded-lg border text-center font-bold transition-all cursor-pointer ${
                  trunkOpen
                    ? "bg-[var(--theme-primary)] text-[#332200] border-[var(--theme-primary)]"
                    : "bg-white/5 text-[#e2e2e8] border-white/10 hover:bg-white/10"
                }`}
              >
                <span className="material-symbols-outlined block text-lg mb-1">
                  luggage
                </span>
                {trunkOpen ? "TRUNK: OPEN" : "TRUNK"}
              </button>

              <button
                onClick={handleToggleSentry}
                className={`p-2.5 rounded-lg border text-center font-bold transition-all cursor-pointer ${
                  sentryActive
                    ? "bg-rose-500/20 text-rose-400 border-rose-500/40"
                    : "bg-white/5 text-[#849396] border-white/10 hover:bg-white/10"
                }`}
              >
                <span className="material-symbols-outlined block text-lg mb-1">
                  visibility
                </span>
                SENTRY: {sentryActive ? "ON" : "OFF"}
              </button>

              <button
                onClick={handleTriggerPrecondition}
                className={`p-2.5 rounded-lg border text-center font-bold transition-all cursor-pointer ${
                  cabinPreconditioning
                    ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40 animate-pulse"
                    : "bg-white/5 text-[#e2e2e8] border-white/10 hover:bg-white/10"
                }`}
              >
                <span className="material-symbols-outlined block text-lg mb-1">
                  ac_unit
                </span>
                {cabinPreconditioning ? "COOLING..." : "PRECONDITION"}
              </button>
            </div>

            {/* Tire Pressure & Temperature (TPMS) */}
            <div className="bg-black/40 border border-white/10 rounded-lg p-3">
              <div className="font-mono text-[10px] text-[#849396] mb-2 flex justify-between">
                <span>TIRE PRESSURE MONITORING (TPMS)</span>
                <span className="text-emerald-400">ALL NOMINAL</span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center font-mono text-xs">
                <div className="bg-white/5 p-1.5 rounded">
                  <div className="text-[9px] text-[#849396]">FRONT LEFT</div>
                  <div className="font-bold text-[#e2e2e8]">{garageState.tirePressure.fl} PSI</div>
                  <div className="text-[9px] text-[#849396]">72°F</div>
                </div>
                <div className="bg-white/5 p-1.5 rounded">
                  <div className="text-[9px] text-[#849396]">FRONT RIGHT</div>
                  <div className="font-bold text-[#e2e2e8]">{garageState.tirePressure.fr} PSI</div>
                  <div className="text-[9px] text-[#849396]">72°F</div>
                </div>
                <div className="bg-white/5 p-1.5 rounded">
                  <div className="text-[9px] text-[#849396]">REAR LEFT</div>
                  <div className="font-bold text-[#e2e2e8]">{garageState.tirePressure.rl} PSI</div>
                  <div className="text-[9px] text-[#849396]">73°F</div>
                </div>
                <div className="bg-white/5 p-1.5 rounded">
                  <div className="text-[9px] text-[#849396]">REAR RIGHT</div>
                  <div className="font-bold text-[#e2e2e8]">{garageState.tirePressure.rr} PSI</div>
                  <div className="text-[9px] text-[#849396]">73°F</div>
                </div>
              </div>
            </div>
          </div>

          {/* EV Charging Actions */}
          <div className="pt-3 border-t border-white/10 flex gap-3">
            <button
              onClick={() => {
                audioSynth.playPulse();
                onToggleCharge();
              }}
              className={`flex-1 py-2.5 rounded font-headline font-bold text-xs shadow-lg transition-all cursor-pointer ${
                garageState.isCharging
                  ? "bg-rose-500/20 text-rose-400 border border-rose-500/40 hover:bg-rose-500/30"
                  : "bg-emerald-500 text-black hover:opacity-90"
              }`}
            >
              {garageState.isCharging ? "PAUSE CHARGING SESSION" : "START HIGH-KW CHARGING"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
