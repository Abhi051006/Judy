import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { CoreState, ThemeType } from "../types";
import { audioSynth } from "../utils/audioSynth";

interface JarvisHoloCoreProps {
  coreState: CoreState;
  currentTheme: ThemeType;
  micStreamActive?: boolean;
}

export type JarvisHoloMode = "STANDARD" | "ACOUSTIC_CYLINDER" | "TACTICAL_GYRO" | "NEURAL_EXPANSE";

export const JarvisHoloCore: React.FC<JarvisHoloCoreProps> = ({
  coreState,
  currentTheme,
  micStreamActive = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [holoMode, setHoloMode] = useState<JarvisHoloMode>("STANDARD");
  const [azimuthAngle, setAzimuthAngle] = useState(0);
  const [coreHertz, setCoreHertz] = useState("432.8 THz");
  const [stabilityPct, setStabilityPct] = useState(99.9);

  // Three.js References
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  // Dynamic Holographic Objects
  const particleSystemRef = useRef<THREE.Points | null>(null);
  const particleGeoRef = useRef<THREE.BufferGeometry | null>(null);
  const particleOriginalsRef = useRef<Float32Array | null>(null);
  const particlePhasesRef = useRef<Float32Array | null>(null);

  // Waveform Rings (Acoustic Ribbons)
  const waveformRingsRef = useRef<THREE.Line[]>([]);
  const waveformOriginalsRef = useRef<{ radius: number; y: number; segs: number }[]>([]);

  // Stark Gyro & HUD Groups
  const gyroGroupRef = useRef<THREE.Group | null>(null);
  const outerHudGroupRef = useRef<THREE.Group | null>(null);
  const centerCoreMeshRef = useRef<THREE.Mesh | null>(null);
  const innerIcosahedronRef = useRef<THREE.LineSegments | null>(null);
  const projectorBaseGroupRef = useRef<THREE.Group | null>(null);

  // Color Mapping
  const getColorHex = useCallback((): number => {
    if (coreState === "ALERT") return 0xff2244; // Stark Emergency Crimson
    if (coreState === "PROCESSING") return 0xa855f7; // Quantum Arc Violet
    if (coreState === "LISTENING") return 0x00f2ff; // Hologram Arc Cyan

    if (currentTheme === "cyan") return 0x00f2ff; // Arc Reactor Cyan
    if (currentTheme === "purple") return 0xa855f7; // Wakandan / Quantum Violet
    return 0xffb703; // Classic Tony Stark Hologram Amber Gold
  }, [coreState, currentTheme]);

  const getColorCss = useCallback((): string => {
    if (coreState === "ALERT") return "#ff2244";
    if (coreState === "PROCESSING") return "#a855f7";
    if (coreState === "LISTENING") return "#00f2ff";
    if (currentTheme === "cyan") return "#00f2ff";
    if (currentTheme === "purple") return "#a855f7";
    return "#ffb703";
  }, [coreState, currentTheme]);

  // Periodic Telemetry Updates
  useEffect(() => {
    const interval = setInterval(() => {
      const baseHz = coreState === "PROCESSING" ? 840 : coreState === "LISTENING" ? 620 : 432;
      const jitter = (Math.random() * 4 - 2).toFixed(1);
      setCoreHertz(`${(baseHz + parseFloat(jitter)).toFixed(1)} THz`);

      const stab = coreState === "ALERT" ? 84 + Math.random() * 8 : 99.2 + Math.random() * 0.7;
      setStabilityPct(parseFloat(stab.toFixed(2)));
    }, 1200);
    return () => clearInterval(interval);
  }, [coreState]);

  // Main Three.js Scene Setup
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 450;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000);
    camera.position.set(0, 0.5, 9.2);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    rendererRef.current = renderer;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const primaryColor = getColorHex();

    // 1. Create Glowing Dot Texture for Additive Blending
    const createGlowTexture = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, "rgba(255, 255, 255, 1)");
        grad.addColorStop(0.2, "rgba(255, 240, 200, 0.9)");
        grad.addColorStop(0.5, "rgba(255, 180, 50, 0.35)");
        grad.addColorStop(0.85, "rgba(255, 120, 0, 0.08)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);
      }
      return new THREE.CanvasTexture(canvas);
    };
    const glowTexture = createGlowTexture();

    // 2. Central Arc Reactor Plasma Core (Glowing Inner Sun)
    const coreSphereGeo = new THREE.SphereGeometry(0.55, 32, 32);
    const coreSphereMat = new THREE.MeshBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      wireframe: true,
    });
    const centerCoreMesh = new THREE.Mesh(coreSphereGeo, coreSphereMat);
    scene.add(centerCoreMesh);
    centerCoreMeshRef.current = centerCoreMesh;

    // Inner Geodesic Stark Synapse Lattice
    const icosaGeo = new THREE.IcosahedronGeometry(0.9, 1);
    const icosaWireframe = new THREE.WireframeGeometry(icosaGeo);
    const icosaMat = new THREE.LineBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    });
    const innerIcosahedron = new THREE.LineSegments(icosaWireframe, icosaMat);
    scene.add(innerIcosahedron);
    innerIcosahedronRef.current = innerIcosahedron;

    // 3. Iconic Stark J.A.R.V.I.S. Audio Waveform Ribbons (Stacked Concentric Dynamic Rings)
    const ringsGroup = new THREE.Group();
    scene.add(ringsGroup);
    const waveformLines: THREE.Line[] = [];
    const waveformOriginals: { radius: number; y: number; segs: number }[] = [];

    // Create 10 horizontal waveform rings at varying heights like the cylinder audio visualizer in Avengers / Iron Man
    const RING_COUNT = 10;
    const RING_SEGS = 120;
    for (let r = 0; r < RING_COUNT; r++) {
      const normalizedY = (r - (RING_COUNT - 1) / 2) / (RING_COUNT / 2); // -1 to 1
      const y = normalizedY * 1.5;
      // Parabolic radius tapering at top and bottom (cylinder/spherical bulge)
      const baseRadius = 2.0 * Math.sqrt(Math.max(0.1, 1 - (normalizedY * 0.5) ** 2));

      const ringGeo = new THREE.BufferGeometry();
      const ringPositions = new Float32Array((RING_SEGS + 1) * 3);

      for (let s = 0; s <= RING_SEGS; s++) {
        const theta = (s / RING_SEGS) * Math.PI * 2;
        ringPositions[s * 3] = Math.cos(theta) * baseRadius;
        ringPositions[s * 3 + 1] = y;
        ringPositions[s * 3 + 2] = Math.sin(theta) * baseRadius;
      }

      ringGeo.setAttribute("position", new THREE.BufferAttribute(ringPositions, 3));
      const ringMat = new THREE.LineBasicMaterial({
        color: primaryColor,
        transparent: true,
        opacity: 0.4 + (1 - Math.abs(normalizedY)) * 0.4,
        blending: THREE.AdditiveBlending,
        linewidth: 1.5,
      });

      const ringLine = new THREE.Line(ringGeo, ringMat);
      ringsGroup.add(ringLine);
      waveformLines.push(ringLine);
      waveformOriginals.push({ radius: baseRadius, y, segs: RING_SEGS });
    }
    waveformRingsRef.current = waveformLines;
    waveformOriginalsRef.current = waveformOriginals;

    // 4. Stark 14,000 Particle Cloud (Neural Synapse Matrix)
    const PARTICLE_COUNT = 14000;
    const particleGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const originals = new Float32Array(PARTICLE_COUNT * 3);
    const phases = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // Golden Spiral distribution on sphere with radial noise
      const phi = Math.acos(-1 + (2 * i) / PARTICLE_COUNT);
      const theta = Math.sqrt(PARTICLE_COUNT * Math.PI) * phi;
      const radiusVariation = 1.2 + Math.random() * 1.5;

      const x = radiusVariation * Math.cos(theta) * Math.sin(phi);
      const y = radiusVariation * Math.sin(theta) * Math.sin(phi);
      const z = radiusVariation * Math.cos(phi);

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      originals[i * 3] = x;
      originals[i * 3 + 1] = y;
      originals[i * 3 + 2] = z;

      phases[i] = Math.random() * Math.PI * 2;
    }

    particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeoRef.current = particleGeometry;
    particleOriginalsRef.current = originals;
    particlePhasesRef.current = phases;

    const particleMaterial = new THREE.PointsMaterial({
      size: 0.05,
      map: glowTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      color: primaryColor,
    });

    const particlePoints = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particlePoints);
    particleSystemRef.current = particlePoints;

    // 5. Stark Gyroscopic HUD Rings (Multi-Axis Gimbal System)
    const gyroGroup = new THREE.Group();
    scene.add(gyroGroup);
    gyroGroupRef.current = gyroGroup;

    // Outer Gyro Gimbal 1 (Tilted X/Y)
    const gyro1Geo = new THREE.RingGeometry(3.3, 3.32, 96);
    const gyro1Mat = new THREE.MeshBasicMaterial({
      color: primaryColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
    });
    const gyro1 = new THREE.Mesh(gyro1Geo, gyro1Mat);
    gyro1.rotation.x = Math.PI / 4;
    gyroGroup.add(gyro1);

    // Outer Gyro Gimbal 2 (Tilted Y/Z)
    const gyro2Geo = new THREE.RingGeometry(3.6, 3.62, 96);
    const gyro2Mat = new THREE.MeshBasicMaterial({
      color: primaryColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
    });
    const gyro2 = new THREE.Mesh(gyro2Geo, gyro2Mat);
    gyro2.rotation.y = Math.PI / 3;
    gyroGroup.add(gyro2);

    // Outer Gyro Gimbal 3 (Tilted Z/X)
    const gyro3Geo = new THREE.RingGeometry(3.9, 3.92, 96);
    const gyro3Mat = new THREE.MeshBasicMaterial({
      color: primaryColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
    });
    const gyro3 = new THREE.Mesh(gyro3Geo, gyro3Mat);
    gyro3.rotation.z = Math.PI / 6;
    gyroGroup.add(gyro3);

    // 6. Stark HUD Compass Azimuth & Caliper Segment Reticles
    const outerHudGroup = new THREE.Group();
    scene.add(outerHudGroup);
    outerHudGroupRef.current = outerHudGroup;

    // 360 Degree Dial Ticks (Stark aerospace HUD style)
    const dialTickGeo = new THREE.BufferGeometry();
    const dialTickPts: number[] = [];
    const TOTAL_TICKS = 72;
    const DIAL_RADIUS = 4.4;

    for (let t = 0; t < TOTAL_TICKS; t++) {
      const angle = (t / TOTAL_TICKS) * Math.PI * 2;
      const isMajor = t % 6 === 0;
      const tickLength = isMajor ? 0.28 : 0.12;

      const r1 = DIAL_RADIUS;
      const r2 = DIAL_RADIUS + tickLength;

      dialTickPts.push(Math.cos(angle) * r1, Math.sin(angle) * r1, 0);
      dialTickPts.push(Math.cos(angle) * r2, Math.sin(angle) * r2, 0);
    }
    dialTickGeo.setAttribute("position", new THREE.Float32BufferAttribute(dialTickPts, 3));
    const dialTickMat = new THREE.LineSegments(
      dialTickGeo,
      new THREE.LineBasicMaterial({
        color: primaryColor,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
      })
    );
    outerHudGroup.add(dialTickMat);

    // Segmented Rotating Caliper Arcs (Iron Man HUD target brackets)
    const createSegmentedArc = (radius: number, startAngle: number, endAngle: number) => {
      const arcGeo = new THREE.BufferGeometry();
      const pts: number[] = [];
      const steps = 32;
      for (let k = 0; k <= steps; k++) {
        const a = startAngle + (k / steps) * (endAngle - startAngle);
        pts.push(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      }
      arcGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      const arcMat = new THREE.LineBasicMaterial({
        color: primaryColor,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        linewidth: 2,
      });
      return new THREE.Line(arcGeo, arcMat);
    };

    // 4 Quad Calipers
    outerHudGroup.add(createSegmentedArc(4.2, 0.1, Math.PI * 0.4));
    outerHudGroup.add(createSegmentedArc(4.2, Math.PI * 0.6, Math.PI * 0.9));
    outerHudGroup.add(createSegmentedArc(4.2, Math.PI * 1.1, Math.PI * 1.4));
    outerHudGroup.add(createSegmentedArc(4.2, Math.PI * 1.6, Math.PI * 1.9));

    // Corner HUD Target Brackets
    const bracketGeo = new THREE.BufferGeometry();
    const bracketPts: number[] = [];
    const BR = 4.8;
    const BL = 0.5;
    // Top-Left
    bracketPts.push(-BR, BR - BL, 0, -BR, BR, 0, -BR, BR, 0, -BR + BL, BR, 0);
    // Top-Right
    bracketPts.push(BR - BL, BR, 0, BR, BR, 0, BR, BR, 0, BR, BR - BL, 0);
    // Bottom-Left
    bracketPts.push(-BR, -BR + BL, 0, -BR, -BR, 0, -BR, -BR, 0, -BR + BL, -BR, 0);
    // Bottom-Right
    bracketPts.push(BR - BL, -BR, 0, BR, -BR, 0, BR, -BR, 0, BR, -BR + BL, 0);

    bracketGeo.setAttribute("position", new THREE.Float32BufferAttribute(bracketPts, 3));
    const bracketMat = new THREE.LineSegments(
      bracketGeo,
      new THREE.LineBasicMaterial({
        color: primaryColor,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
      })
    );
    outerHudGroup.add(bracketMat);

    // 7. Holographic Workbench Projector Pedestal Base (Tony's Lab Holo-Table)
    const baseGroup = new THREE.Group();
    scene.add(baseGroup);
    projectorBaseGroupRef.current = baseGroup;
    baseGroup.position.y = -2.8;

    // Concentric base emitter rings
    [1.0, 2.0, 3.2, 4.4].forEach((rad, idx) => {
      const baseRingGeo = new THREE.RingGeometry(rad, rad + 0.02, 64);
      const baseRingMat = new THREE.MeshBasicMaterial({
        color: primaryColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.2 - idx * 0.035,
        blending: THREE.AdditiveBlending,
      });
      const bMesh = new THREE.Mesh(baseRingGeo, baseRingMat);
      bMesh.rotation.x = Math.PI / 2;
      baseGroup.add(bMesh);
    });

    // Radial Base Spokes
    const spokeGeo = new THREE.BufferGeometry();
    const spokePts: number[] = [];
    for (let s = 0; s < 12; s++) {
      const ang = (s / 12) * Math.PI * 2;
      spokePts.push(0, 0, 0);
      spokePts.push(Math.cos(ang) * 4.4, 0, Math.sin(ang) * 4.4);
    }
    spokeGeo.setAttribute("position", new THREE.Float32BufferAttribute(spokePts, 3));
    const spokeLine = new THREE.LineSegments(
      spokeGeo,
      new THREE.LineBasicMaterial({
        color: primaryColor,
        transparent: true,
        opacity: 0.15,
        blending: THREE.AdditiveBlending,
      })
    );
    baseGroup.add(spokeLine);

    // Interactive Drag & Momentum Orbit
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;
    let targetRotY = 0;
    let targetRotX = 0;
    let currentRotY = 0;
    let currentRotX = 0;

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const deltaX = e.clientX - prevMouseX;
      const deltaY = e.clientY - prevMouseY;
      targetRotY += deltaX * 0.008;
      targetRotX += deltaY * 0.008;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };
    const onMouseUp = () => {
      isDragging = false;
    };

    // Touch Support
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        isDragging = true;
        prevMouseX = e.touches[0].clientX;
        prevMouseY = e.touches[0].clientY;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!isDragging || e.touches.length !== 1) return;
      const deltaX = e.touches[0].clientX - prevMouseX;
      const deltaY = e.touches[0].clientY - prevMouseY;
      targetRotY += deltaX * 0.008;
      targetRotX += deltaY * 0.008;
      prevMouseX = e.touches[0].clientX;
      prevMouseY = e.touches[0].clientY;
    };
    const onTouchEnd = () => {
      isDragging = false;
    };

    container.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);

    container.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);

    // Resize Handler
    const handleResize = () => {
      if (!container || !camera || !renderer) return;
      const newW = container.clientWidth || 800;
      const newH = container.clientHeight || 450;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };
    window.addEventListener("resize", handleResize);

    // Main Hologram Render Loop
    let clockTime = 0;

    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);
      clockTime += 0.016;

      // Audio Frequency Capture
      const freqs = audioSynth.getAudioFrequencies();
      let audioAmp = 0;
      let bassAmp = 0;
      let trebleAmp = 0;

      for (let f = 0; f < 16; f++) {
        const val = freqs[f] || 0;
        audioAmp += val;
        if (f < 4) bassAmp += val;
        else trebleAmp += val;
      }
      audioAmp = audioAmp / 16 / 255;
      bassAmp = bassAmp / 4 / 255;
      trebleAmp = trebleAmp / 12 / 255;

      // Inertial Orbit Smoothing
      currentRotY += (targetRotY - currentRotY) * 0.08;
      currentRotX += (targetRotX - currentRotX) * 0.08;

      // State Speed Multipliers
      let speedMult = 1.0;
      if (coreState === "PROCESSING") speedMult = 3.2;
      if (coreState === "LISTENING") speedMult = 2.2;
      if (coreState === "ALERT") speedMult = 4.0;

      // 1. Central Plasma Core Pulse
      if (centerCoreMesh) {
        const coreScale = 1 + Math.sin(clockTime * 4) * 0.08 + audioAmp * 0.45;
        centerCoreMesh.scale.set(coreScale, coreScale, coreScale);
        centerCoreMesh.rotation.y += 0.01 * speedMult;
        centerCoreMesh.rotation.x -= 0.007 * speedMult;
      }

      if (innerIcosahedron) {
        const icoScale = 1 + Math.cos(clockTime * 3) * 0.06 + bassAmp * 0.35;
        innerIcosahedron.scale.set(icoScale, icoScale, icoScale);
        innerIcosahedron.rotation.y -= 0.015 * speedMult;
        innerIcosahedron.rotation.z += 0.008 * speedMult;
      }

      // 2. Audio-Reactive Waveform Ribbons (Iconic JARVIS Speaking Waves)
      if (waveformLines.length > 0 && waveformOriginals.length > 0) {
        for (let r = 0; r < waveformLines.length; r++) {
          const line = waveformLines[r];
          const orig = waveformOriginals[r];
          const pos = line.geometry.attributes.position.array as Float32Array;

          // Frequency band mapping for this ring height
          const bandIndex = Math.min(15, Math.floor((r / RING_COUNT) * 16));
          const ringBandAmp = (freqs[bandIndex] || 0) / 255;

          const ringRotSpeed = (r % 2 === 0 ? 0.005 : -0.005) * speedMult;
          line.rotation.y += ringRotSpeed;

          for (let s = 0; s <= orig.segs; s++) {
            const theta = (s / orig.segs) * Math.PI * 2;
            // Harmonic ripples: sinusoidal voice wave + live FFT bump
            const harmonic = Math.sin(theta * 6 + clockTime * 3 + r) * 0.08 * (1 + ringBandAmp * 3);
            const voiceRipple = (audioAmp * 0.4 + ringBandAmp * 0.3) * Math.sin(theta * 12 + clockTime * 5);
            const rad = orig.radius * (1 + harmonic + voiceRipple);

            pos[s * 3] = Math.cos(theta) * rad;
            pos[s * 3 + 1] = orig.y + Math.sin(clockTime * 2 + theta * 3) * 0.04 * (1 + audioAmp * 2);
            pos[s * 3 + 2] = Math.sin(theta) * rad;
          }
          line.geometry.attributes.position.needsUpdate = true;
        }
      }

      // 3. Particle Neural Lattice Deformation
      if (particleGeometry && particleOriginalsRef.current && particlePhasesRef.current) {
        const pos = particleGeometry.attributes.position.array as Float32Array;
        const orig = particleOriginalsRef.current;
        const phases = particlePhasesRef.current;

        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const i3 = i * 3;
          const phase = phases[i];
          const breath = Math.sin(clockTime * 2.2 + phase) * 0.09 * speedMult;
          const voiceDeform = audioAmp * 0.38 * Math.sin(clockTime * 6 + phase * 2);
          const factor = 1 + breath + voiceDeform;

          pos[i3] = orig[i3] * factor;
          pos[i3 + 1] = orig[i3 + 1] * factor;
          pos[i3 + 2] = orig[i3 + 2] * factor;
        }
        particleGeometry.attributes.position.needsUpdate = true;
      }

      // 4. Gyroscopic Gimbals Rotation
      if (gyroGroup) {
        gyroGroup.rotation.y += 0.004 * speedMult;
        gyroGroup.rotation.x = Math.sin(clockTime * 0.5) * 0.15 + currentRotX;
        gyroGroup.rotation.z = Math.cos(clockTime * 0.4) * 0.1;
      }

      // 5. Outer HUD Reticle Dials Counter-Rotation
      if (outerHudGroup) {
        outerHudGroup.rotation.z -= 0.003 * speedMult;
      }

      // 6. Projector Base Hologram Scan
      if (baseGroup) {
        baseGroup.rotation.y += 0.002 * speedMult;
      }

      // 7. Master System Orbit with Auto-Drift
      if (particlePoints) {
        particlePoints.rotation.y = currentRotY + clockTime * 0.03 * speedMult;
        particlePoints.rotation.x = currentRotX * 0.5;
      }
      if (ringsGroup) {
        ringsGroup.rotation.y = currentRotY * 0.8;
        ringsGroup.rotation.x = currentRotX * 0.4;
      }

      // Update HUD Azimuth readout
      const deg = (((particlePoints.rotation.y * 180) / Math.PI) % 360 + 360) % 360;
      setAzimuthAngle(Math.round(deg));

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      container.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      container.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
    };
  }, [getColorHex, coreState]);

  // Update Three.js Materials on Theme/State Change
  useEffect(() => {
    const colorHex = getColorHex();

    if (particleSystemRef.current) {
      (particleSystemRef.current.material as THREE.PointsMaterial).color.setHex(colorHex);
    }
    if (centerCoreMeshRef.current) {
      (centerCoreMeshRef.current.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    }
    if (innerIcosahedronRef.current) {
      (innerIcosahedronRef.current.material as THREE.LineBasicMaterial).color.setHex(colorHex);
    }
    waveformRingsRef.current.forEach((ring) => {
      (ring.material as THREE.LineBasicMaterial).color.setHex(colorHex);
    });
    if (gyroGroupRef.current) {
      gyroGroupRef.current.children.forEach((mesh: any) => {
        if (mesh.material) mesh.material.color.setHex(colorHex);
      });
    }
    if (outerHudGroupRef.current) {
      outerHudGroupRef.current.children.forEach((line: any) => {
        if (line.material) line.material.color.setHex(colorHex);
      });
    }
    if (projectorBaseGroupRef.current) {
      projectorBaseGroupRef.current.children.forEach((line: any) => {
        if (line.material) line.material.color.setHex(colorHex);
      });
    }
  }, [getColorHex]);

  return (
    <div className="w-full h-full relative flex flex-col justify-between select-none">
      {/* Top Stark Telemetry HUD Markers */}
      <div className="absolute top-2 left-3 right-3 flex justify-between items-start pointer-events-none z-10 font-mono text-[10px]">
        <div className="flex flex-col space-y-0.5">
          <div className="flex items-center gap-1.5 font-bold tracking-widest text-[#e2e2e8]">
            <span
              className="inline-block w-2 h-2 rounded-full animate-ping"
              style={{ backgroundColor: getColorCss() }}
            />
            <span style={{ color: getColorCss() }}>STARK INDUSTRIES // J.A.R.V.I.S.</span>
          </div>
          <span className="text-[#849396] text-[9px] tracking-wider">
            MARK VII PROTOCOL // QUANTUM HOLOTANK
          </span>
          <div className="flex items-center gap-3 text-[9px] text-[#a0aab0] pt-1">
            <span>FREQ: <strong className="text-white">{coreHertz}</strong></span>
            <span>AZIMUTH: <strong className="text-white">{azimuthAngle.toString().padStart(3, "0")}°</strong></span>
            <span>STABILITY: <strong className="text-emerald-400">{stabilityPct}%</strong></span>
          </div>
        </div>

        <div className="flex flex-col items-end space-y-1">
          <div
            className="px-2 py-0.5 rounded border text-[9px] font-bold tracking-wider uppercase backdrop-blur-md"
            style={{
              borderColor: `${getColorCss()}66`,
              backgroundColor: `${getColorCss()}15`,
              color: getColorCss(),
            }}
          >
            {coreState === "IDLE" ? "SYS_STANDBY" : `CORE_${coreState}`}
          </div>
          <span className="text-[9px] text-[#849396] font-mono">
            {micStreamActive ? "AUDIO CARRIER: ACTIVE" : "SYNAPSE: SYNTH"}
          </span>
        </div>
      </div>

      {/* 3D WebGL Canvas Viewport */}
      <div
        ref={containerRef}
        className="w-full flex-1 min-h-[300px] md:min-h-[380px] cursor-grab active:cursor-grabbing relative flex items-center justify-center"
      />

      {/* Bottom Stark HUD Calibration Footer */}
      <div className="absolute bottom-2 left-3 right-3 flex justify-between items-end pointer-events-none z-10 font-mono text-[9px] text-[#849396]">
        <div className="flex items-center gap-2">
          <span className="text-[8px] tracking-widest text-[#849396]/80">
            [+] TARGET LOCK: SEC-01
          </span>
          <span className="hidden sm:inline text-[8px] text-[#849396]/60">
            // 14,000 SYNAPSE NODES
          </span>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            onClick={() => audioSynth.playPulse()}
            title="Calibrate Audio Pulse"
            className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-[9px] border border-white/10 text-[#849396] hover:text-white transition-all cursor-pointer"
          >
            CALIBRATE
          </button>
        </div>
      </div>
    </div>
  );
};
