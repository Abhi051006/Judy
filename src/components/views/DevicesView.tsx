import React, { useEffect, useRef, useState } from "react";
import { SmartDevice, VisionScanResult, DroneTelemetry } from "../../types";
import { audioSynth } from "../../utils/audioSynth";

interface DevicesViewProps {
  devices: SmartDevice[];
  onToggleDevice: (id: string) => void;
  onVisionScan?: (imageBase64: string, prompt?: string) => Promise<VisionScanResult | null>;
}

export const DevicesView: React.FC<DevicesViewProps> = ({
  devices,
  onToggleDevice,
  onVisionScan,
}) => {
  const cameraCanvasRef = useRef<HTMLCanvasElement>(null);
  const videoElementRef = useRef<HTMLVideoElement>(null);
  const radarCanvasRef = useRef<HTMLCanvasElement>(null);

  const [useRealCamera, setUseRealCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [isScanningVision, setIsScanningVision] = useState(false);
  const [latestVisionResult, setLatestVisionResult] = useState<VisionScanResult | null>(null);

  // Drone Interactive Telemetry
  const [drone, setDrone] = useState<DroneTelemetry>({
    status: "STANDBY",
    batteryPct: 92,
    altitudeMeters: 0,
    speedMps: 0,
    currentSector: "SECTOR_ALPHA",
    signalStrengthPct: 99,
  });

  // Real Camera Stream Handling
  useEffect(() => {
    if (useRealCamera) {
      navigator.mediaDevices
        .getUserMedia({ video: { width: 640, height: 360 } })
        .then((stream) => {
          setCameraStream(stream);
          if (videoElementRef.current) {
            videoElementRef.current.srcObject = stream;
            videoElementRef.current.play();
          }
        })
        .catch((err) => {
          console.warn("Could not start real camera stream:", err);
          setUseRealCamera(false);
        });
    } else {
      if (cameraStream) {
        cameraStream.getTracks().forEach((t) => t.stop());
        setCameraStream(null);
      }
    }
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [useRealCamera]);

  // Camera Canvas HUD Rendering Loop
  useEffect(() => {
    const canvas = cameraCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frame = 0;
    let animId: number;

    const drawCam = () => {
      animId = requestAnimationFrame(drawCam);
      frame++;

      if (useRealCamera && videoElementRef.current && videoElementRef.current.readyState >= 2) {
        // Draw real webcam feed
        ctx.drawImage(videoElementRef.current, 0, 0, canvas.width, canvas.height);
      } else {
        // Draw simulated CCTV driveway feed
        ctx.fillStyle = "#06090e";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Perspective Driveway Grid
        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(100, 360);
        ctx.lineTo(280, 140);
        ctx.moveTo(540, 360);
        ctx.lineTo(360, 140);
        ctx.stroke();

        // Horizon & Sky
        ctx.strokeStyle = "rgba(0, 242, 255, 0.15)";
        ctx.beginPath();
        ctx.moveTo(0, 140);
        ctx.lineTo(640, 140);
        ctx.stroke();
      }

      // Optical HUD Overlays
      // Motion Bounding Box
      const boxX = 240 + Math.sin(frame * 0.02) * 45;
      const boxY = 130 + Math.cos(frame * 0.02) * 15;
      ctx.strokeStyle = "#00f2ff";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(boxX, boxY, 90, 110);

      // Target Corner Brackets
      const bSize = 10;
      ctx.fillStyle = "#00f2ff";
      ctx.fillRect(boxX - 2, boxY - 2, bSize, 3);
      ctx.fillRect(boxX - 2, boxY - 2, 3, bSize);
      ctx.fillRect(boxX + 90 - bSize + 2, boxY - 2, bSize, 3);
      ctx.fillRect(boxX + 90 - 1, boxY - 2, 3, bSize);

      // Crosshairs
      ctx.beginPath();
      ctx.moveTo(boxX + 45, boxY + 45);
      ctx.lineTo(boxX + 45, boxY + 65);
      ctx.moveTo(boxX + 35, boxY + 55);
      ctx.lineTo(boxX + 55, boxY + 55);
      ctx.stroke();

      ctx.fillStyle = "#00f2ff";
      ctx.font = "10px JetBrains Mono, monospace";
      ctx.fillText("OBJECT: ABHI (RECON 98%)", boxX, boxY - 8);

      // Scanline Raster Sweep
      const scanY = (frame * 2.5) % 360;
      ctx.fillStyle = "rgba(0, 242, 255, 0.08)";
      ctx.fillRect(0, scanY, 640, 4);

      // HUD Watermark
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.font = "10px JetBrains Mono, monospace";
      ctx.fillText(`CAM_01 // DRIVEWAY NORTH // 30 FPS // UTC ${new Date().toLocaleTimeString()}`, 12, 24);
    };

    drawCam();
    return () => cancelAnimationFrame(animId);
  }, [useRealCamera]);

  // Perimeter Drone Interactive Radar Canvas
  useEffect(() => {
    const canvas = radarCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frame = 0;
    let animId: number;

    const drawRadar = () => {
      animId = requestAnimationFrame(drawRadar);
      frame++;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const maxR = Math.min(cx, cy) - 10;

      // Radar Concentric Circles
      ctx.strokeStyle = "rgba(0, 242, 255, 0.15)";
      ctx.lineWidth = 1;
      [0.33, 0.66, 1].forEach((factor) => {
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * factor, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Axis lines
      ctx.beginPath();
      ctx.moveTo(cx, cy - maxR);
      ctx.lineTo(cx, cy + maxR);
      ctx.moveTo(cx - maxR, cy);
      ctx.lineTo(cx + maxR, cy);
      ctx.stroke();

      // Sweeping beam
      const angle = (frame * 0.03) % (Math.PI * 2);
      const beamX = cx + Math.cos(angle) * maxR;
      const beamY = cy + Math.sin(angle) * maxR;

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
      grad.addColorStop(0, "rgba(0, 242, 255, 0.3)");
      grad.addColorStop(1, "rgba(0, 242, 255, 0)");

      ctx.strokeStyle = "rgba(0, 242, 255, 0.7)";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(beamX, beamY);
      ctx.stroke();

      // Drone Position Blip
      let droneX = cx;
      let droneY = cy;
      if (drone.status === "PATROLLING") {
        const droneAngle = frame * 0.015;
        droneX = cx + Math.cos(droneAngle) * (maxR * 0.7);
        droneY = cy + Math.sin(droneAngle) * (maxR * 0.7);
      }

      ctx.fillStyle = "#00f2ff";
      ctx.beginPath();
      ctx.arc(droneX, droneY, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#00f2ff";
      ctx.beginPath();
      ctx.arc(droneX, droneY, 8 + Math.sin(frame * 0.1) * 3, 0, Math.PI * 2);
      ctx.stroke();
    };

    drawRadar();
    return () => cancelAnimationFrame(animId);
  }, [drone.status]);

  // Execute Gemini Vision Scan on Current Feed Frame
  const handlePerformVisionScan = async () => {
    const canvas = cameraCanvasRef.current;
    if (!canvas || !onVisionScan) return;

    setIsScanningVision(true);
    audioSynth.playChime();

    try {
      const base64 = canvas.toDataURL("image/jpeg", 0.85);
      const res = await onVisionScan(base64, "Analyze driveway camera feed for security anomalies, people, vehicles, or hazards");
      if (res) {
        setLatestVisionResult(res);
      }
    } catch (err) {
      console.error("Camera vision scan failed:", err);
    } finally {
      setIsScanningVision(false);
    }
  };

  // Toggle Drone Deployment
  const handleToggleDronePatrol = () => {
    audioSynth.playPulse();
    setDrone((prev) => {
      const nextPatrolling = prev.status !== "PATROLLING";
      return {
        ...prev,
        status: nextPatrolling ? "PATROLLING" : "RTB",
        altitudeMeters: nextPatrolling ? 45 : 0,
        speedMps: nextPatrolling ? 14 : 0,
      };
    });
  };

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Hidden Video for Webcam capture */}
      <video ref={videoElementRef} playsInline autoPlay muted className="hidden" />

      {/* Header */}
      <div className="flex justify-between items-end border-b border-white/10 pb-3">
        <div>
          <h1 className="font-headline font-extrabold text-2xl text-[#e2e2e8]">
            Devices & Surveillance
          </h1>
          <p className="font-mono text-xs text-[var(--theme-primary)] tracking-widest mt-0.5">
            SMART FLEET MANAGEMENT // REAL-TIME OPTICAL CAMERA STREAM
          </p>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs text-[#849396]">
          <span>
            ACTIVE FLEET:{" "}
            <span className="text-[var(--theme-primary)] font-bold">
              {devices.filter((d) => d.isOnline !== false).length} / {devices.length} ONLINE
            </span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1">
        {/* Live Camera Stream Viewport (Col 7) */}
        <div className="lg:col-span-7 glass-panel rounded-xl p-4 flex flex-col justify-between min-h-[380px]">
          <div>
            <div className="flex justify-between items-center mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <h2 className="font-headline font-bold text-sm text-[#e2e2e8]">
                  SURVEILLANCE HUD FEED // {useRealCamera ? "LIVE WEBCAM" : "CCTV DRIVEWAY"}
                </h2>
              </div>

              {/* Source Switcher */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    audioSynth.playClick();
                    setUseRealCamera((prev) => !prev);
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-mono border flex items-center gap-1 transition-all cursor-pointer ${
                    useRealCamera
                      ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-sm"
                      : "bg-white/5 text-[#849396] border-white/10 hover:bg-white/10"
                  }`}
                >
                  <span className="material-symbols-outlined text-xs">
                    {useRealCamera ? "videocam" : "tv"}
                  </span>
                  {useRealCamera ? "SWITCH TO CCTV" : "SWITCH TO WEBCAM"}
                </button>
              </div>
            </div>

            {/* Video Canvas */}
            <div className="w-full bg-black/80 rounded-lg overflow-hidden relative border border-white/10 shadow-inner">
              <canvas
                ref={cameraCanvasRef}
                width={640}
                height={360}
                className="w-full h-auto object-cover block"
              />
            </div>
          </div>

          {/* Camera Action Bar & Vision Scan Trigger */}
          <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-2">
            <div className="font-mono text-xs text-[#849396] flex items-center gap-2">
              <span>RESOLUTION: 1080P HD</span>
              <span>•</span>
              <span>LATENCY: 12ms</span>
            </div>

            <button
              onClick={handlePerformVisionScan}
              disabled={isScanningVision}
              className="w-full sm:w-auto px-4 py-2 bg-[var(--theme-primary)] text-[#332200] font-headline font-bold text-xs rounded shadow-lg hover:opacity-90 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-sm">
                {isScanningVision ? "sync" : "center_focus_strong"}
              </span>
              {isScanningVision ? "PROCESSING AI RECON..." : "SCAN FRAME WITH JUDY VISION"}
            </button>
          </div>

          {/* Latest Vision Recon Card Overlay */}
          {latestVisionResult && (
            <div className="mt-3 p-3 rounded-lg bg-black/60 border border-[var(--theme-primary)]/40 text-xs font-mono space-y-1.5">
              <div className="flex justify-between items-center font-bold text-[10px]">
                <span className="text-[var(--theme-primary)]">
                  LATEST OPTICAL RECON SUMMARY
                </span>
                <span className="text-emerald-400">
                  THREAT: {latestVisionResult.threatLevel}
                </span>
              </div>
              <p className="text-[#e2e2e8]">{latestVisionResult.spokenSummary}</p>
              <div className="flex flex-wrap gap-1 pt-1">
                {latestVisionResult.detectedObjects.map((obj, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded bg-white/10 text-[9px] text-[#849396]"
                  >
                    {obj.label} ({obj.confidence}%)
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Perimeter Drone & Radar Controller (Col 5) */}
        <div className="lg:col-span-5 glass-panel rounded-xl p-4 flex flex-col justify-between min-h-[380px]">
          <div>
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-headline font-bold text-sm text-[#e2e2e8] flex items-center gap-2">
                <span className="material-symbols-outlined text-[var(--theme-primary)]">
                  flight_takeoff
                </span>
                PERIMETER DRONE RADAR
              </h2>
              <span
                className={`font-mono text-xs px-2 py-0.5 rounded border ${
                  drone.status === "PATROLLING"
                    ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40 animate-pulse"
                    : "bg-white/5 text-[#849396] border-white/10"
                }`}
              >
                {drone.status}
              </span>
            </div>

            {/* Radar Canvas */}
            <div className="w-full bg-black/60 rounded-lg p-3 border border-white/10 flex items-center justify-center relative my-2">
              <canvas
                ref={radarCanvasRef}
                width={200}
                height={200}
                className="w-48 h-48 block"
              />
            </div>

            {/* Telemetry Readouts */}
            <div className="grid grid-cols-3 gap-2 font-mono text-xs my-3 text-center">
              <div className="bg-white/5 p-2 rounded border border-white/5">
                <div className="text-[9px] text-[#849396]">BATTERY</div>
                <div className="text-emerald-400 font-bold">{drone.batteryPct}%</div>
              </div>
              <div className="bg-white/5 p-2 rounded border border-white/5">
                <div className="text-[9px] text-[#849396]">ALTITUDE</div>
                <div className="text-[#e2e2e8] font-bold">{drone.altitudeMeters} M</div>
              </div>
              <div className="bg-white/5 p-2 rounded border border-white/5">
                <div className="text-[9px] text-[#849396]">SPEED</div>
                <div className="text-[var(--theme-primary)] font-bold">{drone.speedMps} M/S</div>
              </div>
            </div>
          </div>

          <button
            onClick={handleToggleDronePatrol}
            className="w-full py-2.5 bg-white/10 hover:bg-[var(--theme-primary)]/20 hover:text-[var(--theme-primary)] text-white font-headline font-bold text-xs rounded border border-white/10 transition-all cursor-pointer"
          >
            {drone.status === "PATROLLING" ? "RECALL DRONE TO ROOF DOCK (RTB)" : "DEPLOY PERIMETER PATROL"}
          </button>
        </div>

        {/* Smart IoT Device Fleet Cards (Col 12) */}
        <div className="lg:col-span-12">
          <div className="font-headline font-bold text-sm text-[#e2e2e8] mb-3 flex items-center gap-2">
            <span className="material-symbols-outlined text-[var(--theme-primary)]">
              devices
            </span>
            SMART RESIDENCE IOT FLEET
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {devices.map((device) => {
              return (
                <div
                  key={device.id}
                  className={`p-3 rounded-xl border transition-all flex flex-col justify-between glass-panel ${
                    device.isActive
                      ? "border-[var(--theme-primary)]/40 bg-[var(--theme-primary)]/5"
                      : "border-white/10"
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <div className="p-2 rounded-lg bg-white/5 text-[var(--theme-primary)]">
                        <span className="material-symbols-outlined text-xl">
                          {device.icon}
                        </span>
                      </div>
                      <span
                        className={`font-mono text-[9px] px-1.5 py-0.5 rounded border ${
                          device.isActive
                            ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                            : "bg-white/5 text-[#849396] border-white/10"
                        }`}
                      >
                        {device.status}
                      </span>
                    </div>

                    <h3 className="font-headline font-bold text-xs text-[#e2e2e8] mb-0.5">
                      {device.name}
                    </h3>
                    <p className="font-mono text-[10px] text-[#849396] leading-tight mb-3">
                      {device.stateText}
                    </p>
                  </div>

                  {device.isToggleable && (
                    <button
                      onClick={() => {
                        audioSynth.playClick();
                        onToggleDevice(device.id);
                      }}
                      className={`w-full py-1.5 rounded font-mono text-[10px] font-bold transition-all cursor-pointer ${
                        device.isActive
                          ? "bg-[var(--theme-primary)] text-[#332200]"
                          : "bg-white/10 hover:bg-white/20 text-[#e2e2e8]"
                      }`}
                    >
                      {device.id === "lock-1"
                        ? device.isActive
                          ? "UNLOCK"
                          : "LOCK"
                        : device.isActive
                        ? "DEACTIVATE"
                        : "ACTIVATE"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
