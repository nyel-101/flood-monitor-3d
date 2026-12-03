import React, { useState, useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  Box,
  Layers,
  Eye,
  Radio,
  Droplets,
  Waves,
  Volume2,
  VolumeX,
  CheckCircle2,
  Circle,
  Printer,
  RotateCcw,
  Info,
  Cpu,
  ClipboardCheck,
  Ruler,
} from "lucide-react";

const PART_INFO = {
  n1_casing: {
    title: "Node 1 — IP65 Weatherproof Junction Box",
    node: "Node 1 (Outdoor)",
    dims: "150 × 110 × 70 mm (ABS IP65, 4-screw lid)",
    role: "Industrial outdoor enclosure with corner screw bosses, EPDM rubber gasket, mounting tabs, and waterproof PG7 cable glands.",
    test: "Drill a Ø22mm bottom center hole for the ultrasonic probe and a Ø12mm side hole for the rain sensor cable gland.",
  },
  n1_esp32: {
    title: "ESP32 DevKit V1 (30-Pin Transmitter)",
    node: "Node 1 (Outdoor)",
    dims: "51 × 28 mm (Mounted on brass standoffs)",
    role: "Reads ultrasonic water distance (in meters) and rain intensity (%), then sends packets via LoRa.",
    test: "Power ON and confirm the red onboard LED glows steadily.",
  },
  n1_lora: {
    title: "LoRa SX1278 Ra-02 + 433MHz Antenna",
    node: "Node 1 (Outdoor)",
    dims: "17 × 16 mm module + top SMA bulkhead",
    role: "Transmits flood level (m) and rain % wirelessly over long range to Node 2.",
    test: "Tighten the 433MHz rubber-duck antenna onto the brass SMA connector before powering ON.",
  },
  n1_ultrasonic: {
    title: "Waterproof Ultrasonic Probe (JSN-SR04T)",
    node: "Node 1 (Outdoor)",
    dims: "Ø 22 mm bottom center mount (0.25m – 4.00m range)",
    role: "Faces straight downward through a sealed collar to measure rising water level in meters.",
    test: "Hold a flat board below the probe at different heights; verify Node 2 LCD updates in meters.",
  },
  n1_droplet: {
    title: "Rain Droplet Sensor (MH-RD)",
    node: "Node 1 (Outdoor)",
    dims: "54 × 40 mm plate (35° external L-bracket)",
    role: "Detects rain intensity (0%–100%). Mounted at a 35° angle so water drains off cleanly.",
    test: "Add water drops to the copper comb traces and verify Rain % rises on Node 2 LCD.",
  },
  n2_casing: {
    title: "Node 2 — Desktop Indoor Alert Enclosure",
    node: "Node 2 (Indoor)",
    dims: "185 × 125 × 85 mm (Slanted 16° faceplate)",
    role: "Matte-black desktop enclosure with rubber feet, silkscreened front faceplate, side fan grille, and rocker power switch.",
    test: "Panel cutouts: LCD (72×25mm), 4× LED (Ø5mm), Buzzer (Ø24mm), Fan (40×40mm), Rocker Switch (19×13mm).",
  },
  n2_esp32: {
    title: "ESP32 DevKit V1 (Receiver)",
    node: "Node 2 (Indoor)",
    dims: "51 × 28 mm (Internal base)",
    role: "Decodes LoRa packets and drives the 16x2 LCD, 4 status LEDs, buzzer, and cooling fan.",
    test: "Confirm LCD displays live water level (m) within 3 seconds of powering Node 1.",
  },
  n2_lora: {
    title: "LoRa SX1278 Receiver + Antenna",
    node: "Node 2 (Indoor)",
    dims: "Rear-top SMA antenna bulkhead",
    role: "Receives wireless water level and rain % telemetry from Node 1.",
    test: "Verify signal reception across rooms or outdoors.",
  },
  n2_lcd: {
    title: "16x2 I2C Blue-Backlit LCD",
    node: "Node 2 (Indoor)",
    dims: "80 × 36 mm PCB (72 × 25 mm cutout)",
    role: "Displays Water Level in meters (m) on Line 1, and Rain % + Alert Status (SAFE / MONITOR / WARNING / DANGER) on Line 2.",
    test: "Adjust rear blue I2C potentiometer if text appears too light or blank.",
  },
  n2_leds: {
    title: "4-Level Status LEDs (5mm Panel Mount)",
    node: "Node 2 (Indoor)",
    dims: "4× Ø 5 mm chrome bezel holders",
    role: "Green = SAFE (<1.0m), Yellow = MONITOR (1.0m+), Orange = WARNING (2.0m+), Red = DANGER (3.0m+).",
    test: "Test each threshold and confirm the matching LED lights up.",
  },
  n2_buzzer: {
    title: "Active Piezo Buzzer",
    node: "Node 2 (Indoor)",
    dims: "Ø 24 mm front panel mount",
    role: "Sounds audible alarm automatically on WARNING (2.0m+) and DANGER (3.0m+) flood levels.",
    test: "Trigger WARNING or DANGER level and confirm loud, clear beep.",
  },
  n2_fan: {
    title: "40mm DC Cooling Fan + Guard Grille",
    node: "Node 2 (Indoor)",
    dims: "40 × 40 × 10 mm (Right-side vent)",
    role: "Provides continuous airflow inside the indoor enclosure for 24/7 reliability.",
    test: "Confirm smooth, quiet rotation behind the protective grille.",
  },
};

const CHECKLIST_ITEMS = [
  {
    id: "c1",
    title: "1. Power & Boot Check (Node 1 & Node 2)",
    desc: "Flip Node 2 rocker switch ON and power Node 1. Confirm ESP32 power LEDs glow, cooling fan spins smoothly, and 16x2 LCD turns ON.",
  },
  {
    id: "c2",
    title: "2. Ultrasonic Water Level (Meters) & 4-LED Test",
    desc: "Test sensor distance and confirm LCD updates in meters (m) while LEDs transition: Green (SAFE) → Yellow (MONITOR) → Orange (WARNING) → Red (DANGER).",
  },
  {
    id: "c3",
    title: "3. Rain Droplet % Calibration Test",
    desc: "Wet the tilted MH-RD plate with water drops. Confirm Node 2 LCD Line 2 shows rising Rain % (e.g., R: 45% → R: 90%), then wipe dry to reset to 0%.",
  },
  {
    id: "c4",
    title: "4. LoRa Range & IP65 Enclosure Seal Check",
    desc: "Separate Node 1 and Node 2 by at least 10 meters. Confirm stable readings and check Node 1 rubber gasket and cable glands.",
  },
  {
    id: "c5",
    title: "5. Warning & Danger Buzzer Alarm Test",
    desc: "Trigger WARNING (2.0m+) or DANGER (3.0m+). Confirm the Orange/Red LED lights up and the piezo buzzer sounds clearly.",
  },
];

function getAlertState(waterLevelM, rainPct) {
  if (waterLevelM >= 3.0) {
    return {
      lcdStatus: "DANGER",
      full: "DANGER",
      color: "#ef4444",
      ledIndex: 3,
      alarm: true,
    };
  }
  if (waterLevelM >= 2.0) {
    return {
      lcdStatus: "WARNING",
      full: "WARNING",
      color: "#f97316",
      ledIndex: 2,
      alarm: true,
    };
  }
  if (waterLevelM >= 1.0 || rainPct >= 50) {
    return {
      lcdStatus: "MONITOR",
      full: "MONITOR",
      color: "#eab308",
      ledIndex: 1,
      alarm: false,
    };
  }
  return {
    lcdStatus: "SAFE",
    full: "SAFE",
    color: "#22c55e",
    ledIndex: 0,
    alarm: false,
  };
}

function createRoundedBoxShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function createLabelTexture(text, subtext, bg = "#cbd5e1", fg = "#0f172a") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "rgba(15,23,42,0.25)";
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = fg;
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, 256, 58);
  ctx.font = "600 22px monospace";
  ctx.fillStyle = "#334155";
  ctx.fillText(subtext, 256, 98);
  return new THREE.CanvasTexture(canvas);
}

function createFrontFaceplateTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 480;
  const ctx = canvas.getContext("2d");

  // Matte dark anodized aluminum look
  ctx.fillStyle = "#18212f";
  ctx.fillRect(0, 0, 1024, 480);

  // Subtle brushed border
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 996, 452);

  // Header title
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 24px monospace";
  ctx.fillText("NODE 2 • FLOOD & RAIN ALERT STATION", 42, 56);

  // LED Labels under the 4 LEDs
  const labels = [
    { txt: "SAFE", x: 185, col: "#4ade80" },
    { txt: "MON", x: 315, col: "#facc15" },
    { txt: "WARN", x: 445, col: "#fb923c" },
    { txt: "DANG", x: 575, col: "#f87171" },
  ];
  ctx.font = "bold 20px monospace";
  ctx.textAlign = "center";
  labels.forEach((l) => {
    ctx.fillStyle = l.col;
    ctx.fillText(l.txt, l.x, 428);
  });

  // Buzzer Label
  ctx.fillStyle = "#cbd5e1";
  ctx.fillText("ALARM", 835, 325);

  return new THREE.CanvasTexture(canvas);
}

export default function App() {
  const [activeTab, setActiveTab] = useState("3d");
  const [viewTarget, setViewTarget] = useState("both");
  const [casingMode, setCasingMode] = useState("solid");
  const [waterLevel, setWaterLevel] = useState(0.45); // in meters (0.00m - 4.00m)
  const [rainPct, setRainPct] = useState(20);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [selectedPart, setSelectedPart] = useState("n2_casing");
  const [checkedItems, setCheckedItems] = useState({});

  const mountRef = useRef(null);
  const stateRef = useRef({ viewTarget, casingMode, waterLevel, rainPct });
  const lcdCanvasRef = useRef(null);
  const lcdTextureRef = useRef(null);
  const audioCtxRef = useRef(null);

  useEffect(() => {
    stateRef.current = { viewTarget, casingMode, waterLevel, rainPct };
    drawLcd(waterLevel, rainPct);
  }, [viewTarget, casingMode, waterLevel, rainPct]);

  useEffect(() => {
    const alert = getAlertState(waterLevel, rainPct);
    if (!soundEnabled || !alert.alarm) return;

    const interval = setInterval(
      () => {
        try {
          if (!audioCtxRef.current) {
            audioCtxRef.current = new (
              window.AudioContext || window.webkitAudioContext
            )();
          }
          const ctx = audioCtxRef.current;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "square";
          osc.frequency.setValueAtTime(
            alert.ledIndex === 3 ? 2400 : 1800,
            ctx.currentTime,
          );
          gain.gain.setValueAtTime(0.05, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.2);
        } catch {
          // Ignore audio autoplay restrictions
        }
      },
      alert.ledIndex === 3 ? 450 : 900,
    );

    return () => clearInterval(interval);
  }, [soundEnabled, waterLevel, rainPct]);

  function drawLcd(levelM, rain) {
    const canvas = lcdCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const alert = getAlertState(levelM, rain);

    ctx.fillStyle = "#0a3d91";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(255,255,255,0.07)";
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 16; c++) {
        ctx.fillRect(16 + c * 30, 18 + r * 54, 24, 42);
      }
    }

    ctx.fillStyle = "#e0f2fe";
    ctx.font = "bold 31px monospace";

    // Line 1: Water Level in Meters (e.g., WATER LVL: 1.45m)
    const line1 = `WATER LVL:${levelM.toFixed(2).padStart(5, " ")}m`;
    // Line 2: Rain % + Status (e.g., R: 45% MONITOR)
    const line2 =
      `R:${String(rain).padStart(3, " ")}% ${alert.lcdStatus}`.slice(0, 16);

    ctx.fillText(line1, 18, 51);
    ctx.fillText(line2, 18, 105);

    if (lcdTextureRef.current) {
      lcdTextureRef.current.needsUpdate = true;
    }
  }

  useEffect(() => {
    if (activeTab !== "3d" || !mountRef.current) return;

    const container = mountRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#090d16");
    scene.fog = new THREE.Fog("#090d16", 18, 36);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 4.8, 10.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3.5;
    controls.maxDistance = 22;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;

    // 3-Point Studio Lighting
    scene.add(new THREE.HemisphereLight(0xf1f5f9, 0x0f172a, 0.75));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(7, 12, 9);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.7);
    fillLight.position.set(-9, 5, 4);
    scene.add(fillLight);

    const backLight = new THREE.DirectionalLight(0x94a3b8, 0.5);
    backLight.position.set(0, 6, -10);
    scene.add(backLight);

    // Workbench Ground Plane + Grid
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({
        color: "#0b1120",
        roughness: 0.85,
        metalness: 0.1,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.1;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(28, 28, 0x1e293b, 0x131c2e);
    grid.position.y = -2.09;
    scene.add(grid);

    const clickableMeshes = [];
    const tagPart = (mesh, partId) => {
      mesh.userData.partId = partId;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      clickableMeshes.push(mesh);
      return mesh;
    };

    // ==================== DETAILED ESP32 ====================
    const createESP32 = (partId) => {
      const grp = new THREE.Group();
      const pcb = tagPart(
        new THREE.Mesh(
          new THREE.BoxGeometry(1.2, 0.06, 0.62),
          new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.45 }),
        ),
        partId,
      );
      grp.add(pcb);

      const shield = tagPart(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.44, 0.09, 0.4),
          new THREE.MeshStandardMaterial({
            color: "#cbd5e1",
            metalness: 0.85,
            roughness: 0.2,
          }),
        ),
        partId,
      );
      shield.position.set(-0.24, 0.07, 0);
      grp.add(shield);

      const usb = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.08, 0.2),
        new THREE.MeshStandardMaterial({
          color: "#e2e8f0",
          metalness: 0.9,
          roughness: 0.2,
        }),
      );
      usb.position.set(0.55, 0.06, 0);
      grp.add(usb);

      const pinMat = new THREE.MeshStandardMaterial({
        color: "#facc15",
        metalness: 0.9,
        roughness: 0.2,
      });
      const headerMat = new THREE.MeshStandardMaterial({
        color: "#0f172a",
        roughness: 0.8,
      });
      [-0.26, 0.26].forEach((zRow) => {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.06, 0.06),
          headerMat,
        );
        strip.position.set(0.02, 0.05, zRow);
        grp.add(strip);
        for (let p = 0; p < 12; p++) {
          const pin = new THREE.Mesh(
            new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6),
            pinMat,
          );
          pin.position.set(-0.42 + p * 0.08, 0.04, zRow);
          grp.add(pin);
        }
      });

      const pwrLed = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 10, 10),
        new THREE.MeshStandardMaterial({
          color: "#ef4444",
          emissive: "#ef4444",
          emissiveIntensity: 2.2,
        }),
      );
      pwrLed.position.set(0.28, 0.06, 0.12);
      grp.add(pwrLed);
      return grp;
    };

    // ==================== DETAILED LORA SX1278 ====================
    const createLoRa = (partId) => {
      const grp = new THREE.Group();
      const board = tagPart(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.56, 0.06, 0.56),
          new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.35 }),
        ),
        partId,
      );
      grp.add(board);

      const rfCan = tagPart(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.09, 0.36),
          new THREE.MeshStandardMaterial({
            color: "#e2e8f0",
            metalness: 0.85,
            roughness: 0.2,
          }),
        ),
        partId,
      );
      rfCan.position.y = 0.07;
      grp.add(rfCan);

      const smaHex = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.22, 6),
        new THREE.MeshStandardMaterial({
          color: "#eab308",
          metalness: 0.85,
          roughness: 0.2,
        }),
      );
      smaHex.position.set(0, 0.24, -0.18);
      grp.add(smaHex);

      const antBase = tagPart(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.085, 0.35, 16),
          new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.6 }),
        ),
        partId,
      );
      antBase.position.set(0, 0.52, -0.18);
      grp.add(antBase);

      const antMast = tagPart(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.042, 0.06, 1.35, 16),
          new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.55 }),
        ),
        partId,
      );
      antMast.position.set(0, 1.34, -0.18);
      grp.add(antMast);

      return grp;
    };

    // ==================== NODE 1 (REALISTIC IP65 JUNCTION BOX) ====================
    const node1Group = new THREE.Group();
    node1Group.position.set(-3.4, 0, 0);
    scene.add(node1Group);

    const n1CasingMat = new THREE.MeshStandardMaterial({
      color: "#d4dce6",
      roughness: 0.36,
      metalness: 0.08,
    });
    const n1LidMat = new THREE.MeshStandardMaterial({
      color: "#e2e8f0",
      roughness: 0.28,
      metalness: 0.08,
    });

    // Rounded ABS Enclosure Shell (Extruded with bevel)
    const n1Base = new THREE.Group();
    const n1BodyShape = createRoundedBoxShape(2.8, 2.2, 0.18);
    const n1BodyGeo = new THREE.ExtrudeGeometry(n1BodyShape, {
      depth: 1.24,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    n1BodyGeo.rotateX(Math.PI / 2);
    const n1BodyMesh = tagPart(
      new THREE.Mesh(n1BodyGeo, n1CasingMat),
      "n1_casing",
    );
    n1BodyMesh.position.y = 0.6;
    n1Base.add(n1BodyMesh);

    // 4 External Wall-Mounting Ears with Bolt Holes
    [-1.56, 1.56].forEach((xEar) => {
      [-0.74, 0.74].forEach((zEar) => {
        const ear = tagPart(
          new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.34), n1CasingMat),
          "n1_casing",
        );
        ear.position.set(xEar, -0.62, zEar);
        n1Base.add(ear);
        const hole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 0.14, 12),
          new THREE.MeshStandardMaterial({ color: "#1e293b" }),
        );
        hole.position.set(xEar + (xEar > 0 ? 0.04 : -0.04), -0.62, zEar);
        n1Base.add(hole);
      });
    });

    // Waterproof PG7 Cable Gland on Right Wall (for Rain Sensor cable)
    const sideGland = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.12, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.5 }),
    );
    sideGland.rotation.z = Math.PI / 2;
    sideGland.position.set(1.48, 0.05, 0.2);
    n1Base.add(sideGland);

    // EPDM Black Rubber Gasket
    const gasketShape = createRoundedBoxShape(2.74, 2.14, 0.16);
    const gasketGeo = new THREE.ExtrudeGeometry(gasketShape, {
      depth: 0.06,
      bevelEnabled: false,
    });
    gasketGeo.rotateX(Math.PI / 2);
    const gasket = new THREE.Mesh(
      gasketGeo,
      new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.9 }),
    );
    gasket.position.y = 0.68;
    n1Base.add(gasket);
    node1Group.add(n1Base);

    // Rounded IP65 Lid with 4 Stainless Screws + Printed Spec Label
    const n1Lid = new THREE.Group();
    const lidShape = createRoundedBoxShape(2.86, 2.26, 0.2);
    const lidGeo = new THREE.ExtrudeGeometry(lidShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    lidGeo.rotateX(Math.PI / 2);
    const lidSlab = tagPart(new THREE.Mesh(lidGeo, n1LidMat), "n1_casing");
    lidSlab.position.y = 0.08;
    n1Lid.add(lidSlab);

    // Top Industrial Label
    const n1LabelMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 0.45),
      new THREE.MeshBasicMaterial({
        map: createLabelTexture(
          "NODE 1 • OUTDOOR IP65",
          "ULTRASONIC + RAIN + LORA",
        ),
      }),
    );
    n1LabelMesh.rotation.x = -Math.PI / 2;
    n1LabelMesh.position.set(-0.2, 0.13, 0.35);
    n1Lid.add(n1LabelMesh);

    [
      [-1.2, -0.9],
      [1.2, -0.9],
      [-1.2, 0.9],
      [1.2, 0.9],
    ].forEach(([sx, sz]) => {
      const screw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.22, 12),
        new THREE.MeshStandardMaterial({
          color: "#64748b",
          metalness: 0.88,
          roughness: 0.2,
        }),
      );
      screw.position.set(sx, 0.03, sz);
      n1Lid.add(screw);
    });
    n1Lid.position.y = 0.72;
    node1Group.add(n1Lid);

    // Node 1 Internals
    const n1Esp32 = createESP32("n1_esp32");
    n1Esp32.position.set(-0.48, -0.42, 0.15);
    node1Group.add(n1Esp32);

    const n1Lora = createLoRa("n1_lora");
    n1Lora.position.set(0.68, -0.42, -0.2);
    node1Group.add(n1Lora);

    // Waterproof Ultrasonic Probe (JSN-SR04T)
    const ultrasonicGrp = new THREE.Group();
    const glandNut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.16, 6),
      new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.45 }),
    );
    ultrasonicGrp.add(glandNut);

    const probeBody = tagPart(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.42, 24),
        new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.38 }),
      ),
      "n1_ultrasonic",
    );
    probeBody.position.y = -0.28;
    ultrasonicGrp.add(probeBody);

    const probeFace = tagPart(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.04, 24),
        new THREE.MeshStandardMaterial({
          color: "#cbd5e1",
          metalness: 0.85,
          roughness: 0.2,
        }),
      ),
      "n1_ultrasonic",
    );
    probeFace.position.y = -0.5;
    ultrasonicGrp.add(probeFace);

    ultrasonicGrp.position.set(0, -0.78, 0);
    node1Group.add(ultrasonicGrp);

    const sonarRings = [];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.16, 0.21, 28),
        new THREE.MeshBasicMaterial({
          color: "#38bdf8",
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.7,
        }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, -1.35 - i * 0.32, 0);
      ring.userData.phase = i / 3;
      node1Group.add(ring);
      sonarRings.push(ring);
    }

    // Rain Droplet Sensor (MH-RD) on 35° L-Bracket
    const dropletGrp = new THREE.Group();
    const bracket = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.08, 0.18),
      new THREE.MeshStandardMaterial({ color: "#64748b", metalness: 0.5 }),
    );
    bracket.position.set(-0.22, 0, 0);
    dropletGrp.add(bracket);

    const plate = tagPart(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.05, 0.68),
        new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.45 }),
      ),
      "n1_droplet",
    );
    plate.position.set(0.32, 0.12, 0);
    plate.rotation.z = -0.55;
    dropletGrp.add(plate);

    const traceMat = new THREE.MeshStandardMaterial({
      color: "#d97706",
      metalness: 0.85,
      roughness: 0.2,
    });
    for (let i = -4; i <= 4; i++) {
      const trace = tagPart(
        new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.015, 0.028), traceMat),
        "n1_droplet",
      );
      trace.position.set(0.32, 0.15, i * 0.065);
      trace.rotation.z = -0.55;
      dropletGrp.add(trace);
    }
    dropletGrp.position.set(1.6, 0.24, 0.2);
    node1Group.add(dropletGrp);

    const raindrops = [];
    for (let i = 0; i < 18; i++) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 8, 8),
        new THREE.MeshStandardMaterial({
          color: "#38bdf8",
          emissive: "#0284c7",
          emissiveIntensity: 0.7,
        }),
      );
      drop.scale.set(0.65, 1.9, 0.65);
      drop.userData = {
        x: 1.68 + (Math.random() - 0.5) * 0.75,
        z: 0.2 + (Math.random() - 0.5) * 0.55,
        y: 0.5 + Math.random() * 1.4,
        speed: 0.024 + Math.random() * 0.022,
      };
      drop.position.set(drop.userData.x, drop.userData.y, drop.userData.z);
      drop.visible = false;
      node1Group.add(drop);
      raindrops.push(drop);
    }

    // ==================== NODE 2 (REALISTIC DESKTOP ALERT STATION) ====================
    const node2Group = new THREE.Group();
    node2Group.position.set(3.4, 0, 0);
    scene.add(node2Group);

    const n2CasingMat = new THREE.MeshStandardMaterial({
      color: "#263244",
      roughness: 0.4,
      metalness: 0.2,
    });
    const n2LidMat = new THREE.MeshStandardMaterial({
      color: "#334155",
      roughness: 0.34,
      metalness: 0.22,
    });

    const n2Base = new THREE.Group();
    const n2BodyShape = createRoundedBoxShape(3.35, 2.35, 0.14);
    const n2BodyGeo = new THREE.ExtrudeGeometry(n2BodyShape, {
      depth: 1.46,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    n2BodyGeo.rotateX(Math.PI / 2);
    const n2BodyMesh = tagPart(
      new THREE.Mesh(n2BodyGeo, n2CasingMat),
      "n2_casing",
    );
    n2BodyMesh.position.y = 0.82;
    n2Base.add(n2BodyMesh);

    // 4 Rubber Desktop Feet under Node 2
    [
      [-1.35, -0.85],
      [1.35, -0.85],
      [-1.35, 0.85],
      [1.35, 0.85],
    ].forEach(([fx, fz]) => {
      const foot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 0.12, 16),
        new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.9 }),
      );
      foot.position.set(fx, -0.74, fz);
      n2Base.add(foot);
    });

    // Red Rocker Power Switch on Left Side
    const switchFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.34, 0.24),
      new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.5 }),
    );
    switchFrame.position.set(-1.73, -0.1, 0.45);
    n2Base.add(switchFrame);

    const switchRocker = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.24, 0.16),
      new THREE.MeshStandardMaterial({
        color: "#dc2626",
        emissive: "#991b1b",
        emissiveIntensity: 0.5,
      }),
    );
    switchRocker.rotation.x = 0.2;
    switchRocker.position.set(-1.76, -0.1, 0.45);
    n2Base.add(switchRocker);

    // Silkscreened Slanted Front Faceplate
    const frontPanelGrp = new THREE.Group();
    frontPanelGrp.position.set(0, 0.08, 1.24);
    frontPanelGrp.rotation.x = -0.12;

    const faceplateMesh = tagPart(
      new THREE.Mesh(
        new THREE.BoxGeometry(3.26, 1.48, 0.08),
        new THREE.MeshStandardMaterial({
          map: createFrontFaceplateTexture(),
          roughness: 0.35,
        }),
      ),
      "n2_casing",
    );
    frontPanelGrp.add(faceplateMesh);

    // 16x2 Live LCD Module (Recessed Bezel + Live Canvas)
    const lcdCanvas = document.createElement("canvas");
    lcdCanvas.width = 512;
    lcdCanvas.height = 140;
    lcdCanvasRef.current = lcdCanvas;
    const lcdTex = new THREE.CanvasTexture(lcdCanvas);
    lcdTextureRef.current = lcdTex;
    drawLcd(stateRef.current.waterLevel, stateRef.current.rainPct);

    const lcdBezel = tagPart(
      new THREE.Mesh(
        new THREE.BoxGeometry(1.88, 0.68, 0.08),
        new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.3 }),
      ),
      "n2_lcd",
    );
    lcdBezel.position.set(-0.42, 0.14, 0.06);
    frontPanelGrp.add(lcdBezel);

    const lcdScreen = tagPart(
      new THREE.Mesh(
        new THREE.PlaneGeometry(1.72, 0.52),
        new THREE.MeshBasicMaterial({ map: lcdTex }),
      ),
      "n2_lcd",
    );
    lcdScreen.position.set(-0.42, 0.14, 0.105);
    frontPanelGrp.add(lcdScreen);

    // 4 Realistic 5mm Dome LEDs with Chrome Panel-Mount Bezels
    const ledColors = ["#22c55e", "#eab308", "#f97316", "#ef4444"];
    const ledMeshes = [];
    ledColors.forEach((hex, idx) => {
      const xPos = -1.04 + idx * 0.415;
      const bezel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.115, 0.07, 18),
        new THREE.MeshStandardMaterial({
          color: "#cbd5e1",
          metalness: 0.9,
          roughness: 0.18,
        }),
      );
      bezel.rotation.x = Math.PI / 2;
      bezel.position.set(xPos, -0.36, 0.06);
      frontPanelGrp.add(bezel);

      const ledMat = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.15,
        roughness: 0.15,
      });
      const ledDome = tagPart(
        new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), ledMat),
        "n2_leds",
      );
      ledDome.position.set(xPos, -0.36, 0.11);
      frontPanelGrp.add(ledDome);
      ledMeshes.push(ledDome);
    });

    // Piezo Buzzer on Front Right
    const buzzerBody = tagPart(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.26, 0.14, 24),
        new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.4 }),
      ),
      "n2_buzzer",
    );
    buzzerBody.rotation.x = Math.PI / 2;
    buzzerBody.position.set(1.03, 0.1, 0.08);
    frontPanelGrp.add(buzzerBody);

    const buzzerRingMetal = new THREE.Mesh(
      new THREE.RingGeometry(0.07, 0.12, 20),
      new THREE.MeshStandardMaterial({
        color: "#94a3b8",
        metalness: 0.8,
        side: THREE.DoubleSide,
      }),
    );
    buzzerRingMetal.position.set(1.03, 0.1, 0.155);
    frontPanelGrp.add(buzzerRingMetal);

    const buzzerRings = [];
    for (let i = 0; i < 2; i++) {
      const bRing = new THREE.Mesh(
        new THREE.RingGeometry(0.26, 0.31, 24),
        new THREE.MeshBasicMaterial({
          color: "#ef4444",
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0,
        }),
      );
      bRing.position.set(1.03, 0.1, 0.19);
      bRing.userData.phase = i * 0.5;
      frontPanelGrp.add(bRing);
      buzzerRings.push(bRing);
    }

    node2Group.add(n2Base);
    node2Group.add(frontPanelGrp);

    // Removable Beveled Top Cover
    const n2LidShape = createRoundedBoxShape(3.4, 2.4, 0.16);
    const n2LidGeo = new THREE.ExtrudeGeometry(n2LidShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    n2LidGeo.rotateX(Math.PI / 2);
    const n2Lid = tagPart(new THREE.Mesh(n2LidGeo, n2LidMat), "n2_casing");
    n2Lid.position.y = 0.96;
    node2Group.add(n2Lid);

    // Node 2 Internals
    const n2Esp32 = createESP32("n2_esp32");
    n2Esp32.position.set(-0.55, -0.45, -0.2);
    node2Group.add(n2Esp32);

    const n2Lora = createLoRa("n2_lora");
    n2Lora.position.set(0.75, -0.45, -0.38);
    node2Group.add(n2Lora);

    // 40mm DC Cooling Fan + Metal Finger Guard on Right Side
    const fanGrp = new THREE.Group();
    const fanFrame = tagPart(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.98, 0.98),
        new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.45 }),
      ),
      "n2_fan",
    );
    fanGrp.add(fanFrame);

    // Protective Wire Fan Guard Rings
    [0.2, 0.34, 0.45].forEach((rad) => {
      const guardRing = new THREE.Mesh(
        new THREE.TorusGeometry(rad, 0.014, 8, 28),
        new THREE.MeshStandardMaterial({
          color: "#94a3b8",
          metalness: 0.85,
          roughness: 0.25,
        }),
      );
      guardRing.rotation.y = Math.PI / 2;
      guardRing.position.x = 0.1;
      fanGrp.add(guardRing);
    });

    const fanRotor = new THREE.Group();
    const hub = tagPart(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.15, 0.18, 18),
        new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.4 }),
      ),
      "n2_fan",
    );
    hub.rotation.z = Math.PI / 2;
    fanRotor.add(hub);

    for (let i = 0; i < 7; i++) {
      const blade = tagPart(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.34, 0.13),
          new THREE.MeshStandardMaterial({ color: "#38bdf8", roughness: 0.3 }),
        ),
        "n2_fan",
      );
      const angle = (i / 7) * Math.PI * 2;
      blade.position.set(0.03, Math.cos(angle) * 0.25, Math.sin(angle) * 0.25);
      blade.rotation.x = angle;
      blade.rotation.y = 0.38;
      fanRotor.add(blade);
    }
    fanGrp.add(fanRotor);
    fanGrp.position.set(1.75, 0.1, 0);
    node2Group.add(fanGrp);

    // ==================== LORA WIRELESS BRIDGE ====================
    const bridgeGroup = new THREE.Group();
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-2.72, 1.55, -0.38),
      new THREE.Vector3(0, 3.05, -0.38),
      new THREE.Vector3(4.15, 1.55, -0.56),
    );
    const arcGeo = new THREE.BufferGeometry().setFromPoints(
      curve.getPoints(40),
    );
    const arcLine = new THREE.Line(
      arcGeo,
      new THREE.LineDashedMaterial({
        color: "#38bdf8",
        dashSize: 0.2,
        gapSize: 0.12,
        transparent: true,
        opacity: 0.65,
      }),
    );
    arcLine.computeLineDistances();
    bridgeGroup.add(arcLine);

    const packets = [];
    for (let i = 0; i < 3; i++) {
      const pkt = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 12, 12),
        new THREE.MeshStandardMaterial({
          color: "#38bdf8",
          emissive: "#38bdf8",
          emissiveIntensity: 2,
        }),
      );
      pkt.userData.t = i / 3;
      bridgeGroup.add(pkt);
      packets.push(pkt);
    }
    scene.add(bridgeGroup);

    // Raycaster for Part Inspection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e) => {
      const dist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y,
      );
      if (dist > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0 && hits[0].object.userData.partId) {
        setSelectedPart(hits[0].object.userData.partId);
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", handleResize);

    let animId;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      const {
        viewTarget: vt,
        casingMode: cm,
        waterLevel: wl,
        rainPct: rp,
      } = stateRef.current;

      node1Group.visible = vt === "both" || vt === "node1";
      node2Group.visible = vt === "both" || vt === "node2";
      bridgeGroup.visible = vt === "both";

      const targetX = vt === "node1" ? -3.4 : vt === "node2" ? 3.4 : 0;
      controls.target.x += (targetX - controls.target.x) * 0.08;

      const isXray = cm === "xray";
      [n1CasingMat, n1LidMat, n2CasingMat, n2LidMat].forEach((mat) => {
        mat.transparent = isXray;
        mat.opacity = isXray ? 0.22 : 1;
        mat.depthWrite = !isXray;
      });

      const n1LidTargetY = cm === "exploded" ? 2.15 : 0.72;
      const n2LidTargetY = cm === "exploded" ? 2.25 : 0.96;
      n1Lid.position.y += (n1LidTargetY - n1Lid.position.y) * 0.1;
      n2Lid.position.y += (n2LidTargetY - n2Lid.position.y) * 0.1;

      fanRotor.rotation.x += dt * 12;

      sonarRings.forEach((ring) => {
        ring.userData.phase = (ring.userData.phase + dt * 0.8) % 1;
        const p = ring.userData.phase;
        ring.position.y = -1.35 - p * 0.9;
        const s = 0.6 + p * 1.6;
        ring.scale.set(s, s, 1);
        ring.material.opacity = (1 - p) * 0.75;
      });

      const activeDropCount = Math.round((rp / 100) * raindrops.length);
      raindrops.forEach((drop, idx) => {
        const active = idx < activeDropCount;
        drop.visible = active;
        if (active) {
          drop.position.y -= drop.userData.speed * (0.8 + rp / 100);
          if (drop.position.y < 0.35) {
            drop.position.y = 1.85;
          }
        }
      });

      const alert = getAlertState(wl, rp);
      ledMeshes.forEach((led, idx) => {
        led.material.emissiveIntensity = idx === alert.ledIndex ? 3.4 : 0.08;
      });

      buzzerRings.forEach((ring) => {
        if (alert.alarm) {
          ring.userData.phase = (ring.userData.phase + dt * 1.8) % 1;
          const p = ring.userData.phase;
          const s = 1 + p * 2.2;
          ring.scale.set(s, s, 1);
          ring.material.opacity = (1 - p) * 0.85;
        } else {
          ring.material.opacity = 0;
        }
      });

      if (bridgeGroup.visible) {
        packets.forEach((pkt) => {
          pkt.userData.t = (pkt.userData.t + dt * 0.35) % 1;
          pkt.position.copy(curve.getPointAt(pkt.userData.t));
        });
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      renderer.dispose();
    };
  }, [activeTab]);

  const alertState = getAlertState(waterLevel, rainPct);
  const completedCount = Object.values(checkedItems).filter(Boolean).length;
  const progressPct = Math.round(
    (completedCount / CHECKLIST_ITEMS.length) * 100,
  );
  const partDetails = PART_INFO[selectedPart] || PART_INFO.n2_casing;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-400">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-base sm:text-lg leading-tight">
              Flood & Rain Monitoring System — 3D Casing & Testing Guide
            </h1>
            <p className="text-xs text-slate-400">
              Node 1 (Outdoor IP65) ↔ LoRa 433MHz ↔ Node 2 (Indoor Alert
              Station)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("3d")}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
              activeTab === "3d"
                ? "bg-sky-500 text-slate-950"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            <Box className="w-4 h-4" />
            3D Casing & Simulator
          </button>
          <button
            onClick={() => setActiveTab("checklist")}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
              activeTab === "checklist"
                ? "bg-sky-500 text-slate-950"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            Delivery Checklist ({completedCount}/{CHECKLIST_ITEMS.length})
          </button>
        </div>
      </header>

      {activeTab === "3d" ? (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-8 xl:col-span-9 relative min-h-[460px] lg:min-h-[calc(100vh-65px)] bg-[#090d16]">
            <div
              ref={mountRef}
              className="w-full h-full cursor-grab active:cursor-grabbing"
            />

            <div className="absolute top-3 left-3 flex flex-wrap gap-2">
              <div className="bg-slate-900/85 backdrop-blur border border-slate-700/80 rounded-lg p-1 flex gap-1">
                {[
                  { id: "both", label: "Full System" },
                  { id: "node1", label: "Node 1 (3D)" },
                  { id: "node2", label: "Node 2 (3D)" },
                ].map((btn) => (
                  <button
                    key={btn.id}
                    onClick={() => setViewTarget(btn.id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                      viewTarget === btn.id
                        ? "bg-sky-500 text-slate-950"
                        : "text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              <div className="bg-slate-900/85 backdrop-blur border border-slate-700/80 rounded-lg p-1 flex gap-1">
                {[
                  { id: "solid", label: "Solid", icon: Box },
                  { id: "xray", label: "X-Ray", icon: Eye },
                  { id: "exploded", label: "Exploded", icon: Layers },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setCasingMode(id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1 transition ${
                      casingMode === id
                        ? "bg-emerald-500 text-slate-950"
                        : "text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur border border-slate-800 px-3 py-1.5 rounded-lg text-xs text-slate-400">
              Drag to rotate 360° • Scroll to zoom • Click any 3D component for
              casing dimensions
            </div>
          </div>

          <aside className="lg:col-span-4 xl:col-span-3 border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900/60 p-4 flex flex-col gap-4 overflow-y-auto">
            {/* Live Sensor Simulator */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold flex items-center gap-2 text-sky-400">
                  <Waves className="w-4 h-4" />
                  Live System Simulator
                </h2>
                <span
                  className="text-xs font-bold px-2 py-0.5 rounded-full"
                  style={{
                    backgroundColor: `${alertState.color}22`,
                    color: alertState.color,
                    border: `1px solid ${alertState.color}55`,
                  }}
                >
                  {alertState.full}
                </span>
              </div>

              {/* Water Level Slider (Meters) */}
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-400">
                    Water Level (Ultrasonic)
                  </span>
                  <span className="font-mono font-bold text-slate-100">
                    {waterLevel.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={0.05}
                  value={waterLevel}
                  onChange={(e) => setWaterLevel(Number(e.target.value))}
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                  <span>0.0m (Safe)</span>
                  <span>1.0m</span>
                  <span>2.0m</span>
                  <span>3.0m+ (Danger)</span>
                </div>
              </div>

              {/* Rain Intensity % Slider */}
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Droplets className="w-3.5 h-3.5 text-sky-400" />
                    Rain Intensity (Droplet)
                  </span>
                  <span className="font-mono font-bold text-sky-300">
                    {rainPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={rainPct}
                  onChange={(e) => setRainPct(Number(e.target.value))}
                  className="w-full accent-sky-400 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                  <span>0% (Dry)</span>
                  <span>50% (Light)</span>
                  <span>100% (Heavy)</span>
                </div>
              </div>

              <button
                onClick={() => setSoundEnabled((s) => !s)}
                className={`w-full px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition ${
                  soundEnabled
                    ? "bg-rose-500/20 border-rose-400 text-rose-300"
                    : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
                Buzzer Audio: {soundEnabled ? "ON" : "MUTED"}
              </button>
            </div>

            {/* Selected Part Inspector + Casing Dimensions */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <Info className="w-4 h-4" />
                Casing & Component Spec
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-slate-500">
                  {partDetails.node}
                </span>
                <h3 className="font-bold text-sm text-slate-100">
                  {partDetails.title}
                </h3>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2.5 py-1.5">
                <Ruler className="w-3.5 h-3.5 shrink-0" />
                <span className="font-mono">{partDetails.dims}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {partDetails.role}
              </p>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                <span className="text-[10px] font-bold uppercase text-sky-400 block mb-0.5">
                  Fabrication / Test Note
                </span>
                <p className="text-xs text-slate-300">{partDetails.test}</p>
              </div>
            </div>

            {/* Hardware Spec Quick List */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
              <h3 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-sky-400" />
                Hardware Components (Click to Inspect)
              </h3>
              <div className="space-y-2">
                <div>
                  <p className="text-[11px] font-semibold text-slate-400 mb-1">
                    Node 1 (Outdoor)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "n1_casing",
                      "n1_esp32",
                      "n1_lora",
                      "n1_ultrasonic",
                      "n1_droplet",
                    ].map((id) => (
                      <button
                        key={id}
                        onClick={() => setSelectedPart(id)}
                        className={`px-2 py-1 rounded text-[11px] border transition ${
                          selectedPart === id
                            ? "bg-sky-500/20 border-sky-400 text-sky-300"
                            : "bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800"
                        }`}
                      >
                        {id.replace("n1_", "").toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-slate-400 mb-1">
                    Node 2 (Indoor)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "n2_casing",
                      "n2_esp32",
                      "n2_lora",
                      "n2_lcd",
                      "n2_leds",
                      "n2_buzzer",
                      "n2_fan",
                    ].map((id) => (
                      <button
                        key={id}
                        onClick={() => setSelectedPart(id)}
                        className={`px-2 py-1 rounded text-[11px] border transition ${
                          selectedPart === id
                            ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                            : "bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800"
                        }`}
                      >
                        {id.replace("n2_", "").toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      ) : (
        <main className="max-w-3xl w-full mx-auto p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">
                Client Delivery & Field Testing Checklist
              </h2>
              <p className="text-sm text-slate-400">
                Gamitin ito pag-deliver para mabilis at walang hassle ang
                testing ng Node 1 at Node 2.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setCheckedItems({})}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
              <button
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / PDF
              </button>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex justify-between text-xs mb-2">
              <span className="text-slate-400">Testing Progress</span>
              <span className="font-bold text-sky-400">
                {progressPct}% Complete
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-3">
            {CHECKLIST_ITEMS.map((item) => {
              const checked = !!checkedItems[item.id];
              return (
                <button
                  key={item.id}
                  onClick={() =>
                    setCheckedItems((prev) => ({
                      ...prev,
                      [item.id]: !prev[item.id],
                    }))
                  }
                  className={`w-full text-left p-4 rounded-xl border transition flex items-start gap-3 ${
                    checked
                      ? "bg-emerald-500/10 border-emerald-500/40"
                      : "bg-slate-900 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  {checked ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h3
                      className={`font-semibold text-sm ${
                        checked
                          ? "line-through text-emerald-300"
                          : "text-slate-100"
                      }`}
                    >
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </main>
      )}
    </div>
  );
}
