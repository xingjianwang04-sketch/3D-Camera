/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, Grid, ContactShadows, Html, useHelper, Loader, Environment } from "@react-three/drei";
import * as THREE from "three";
import { motion, AnimatePresence } from "motion/react";
import { Camera, Copy, RotateCcw, Monitor, Info, Layers, Maximize, Smartphone } from "lucide-react";

// Types
interface CameraState {
  x: number;
  y: number;
  z: number;
  distance: number;
  height: number;
  azimuth: number; // angle around y axis
  polar: number;   // angle from y axis
  fov: number;
}

const FOCAL_LENGTHS = [
  { mm: 14, label: "Ultra Wide", fov: 114, distance: 1.5 },
  { mm: 24, label: "Wide Angle", fov: 84, distance: 3.2 },
  { mm: 35, label: "Documentary", fov: 63, distance: 4.5 },
  { mm: 50, label: "Portrait", fov: 46, distance: 6.5 },
  { mm: 85, label: "Detailed", fov: 28, distance: 11.0 },
  { mm: 200, label: "Telephoto", fov: 12, distance: 22.0 },
];

const A = 0.22; // One head length

const BODY_PARTS = [
  { name: "Head", y: 8.2 * A },
  { name: "Shoulders", y: 7.1 * A },
  { name: "Chest", y: 6.4 * A },
  { name: "Belly", y: 5.4 * A },
  { name: "Waist", y: 4.7 * A },
  { name: "Hips", y: 3.9 * A },
  { name: "Knees", y: 2.2 * A },
  { name: "Feet", y: 0.1 * A },
];

// 3D Subject Component - Realistic 8-Head Proportions
function Subject() {
  const skinColor = "#e2e8f0";
  const clothColor = "#334155";

  return (
    <group position={[0, 0, 0]}>
      {/* Head + Neck */}
      <group position={[0, 7.5 * A, 0]}>
        {/* Head */}
        <mesh position={[0, 0.4 * A, 0]} castShadow>
          <sphereGeometry args={[0.35 * A, 20, 20]} />
          <meshStandardMaterial color={skinColor} roughness={0.4} />
        </mesh>
        
        {/* Eyes (Prominent) */}
        <group position={[0, 0.45 * A, 0.3 * A]}>
          <mesh position={[0.12 * A, 0, 0]}>
            <sphereGeometry args={[0.04 * A, 12, 12]} />
            <meshStandardMaterial color="#000000" roughness={0.1} />
          </mesh>
          <mesh position={[-0.12 * A, 0, 0]}>
            <sphereGeometry args={[0.04 * A, 12, 12]} />
            <meshStandardMaterial color="#000000" roughness={0.1} />
          </mesh>
        </group>

        {/* Neck */}
        <mesh position={[0, 0, 0]} castShadow>
          <cylinderGeometry args={[0.18 * A, 0.22 * A, 0.4 * A, 10]} />
          <meshStandardMaterial color={skinColor} />
        </mesh>
      </group>

      {/* Torso (Shoulders to Pelvis) - 8-head proportions */}
      <group position={[0, 4.5 * A, 0]}>
        {/* Upper Chest / Shoulders */}
        <mesh position={[0, 2.3 * A, 0]} castShadow>
          <boxGeometry args={[1.6 * A, 0.8 * A, 0.6 * A]} />
          <meshStandardMaterial color={clothColor} roughness={0.6} />
        </mesh>
        {/* Middle Torso / Belly */}
        <mesh position={[0, 1.4 * A, 0]} castShadow>
          <boxGeometry args={[1.2 * A, 0.7 * A, 0.5 * A]} />
          <meshStandardMaterial color={clothColor} roughness={0.5} />
        </mesh>
        {/* Pelvis/Hips (Waist area) */}
        <mesh position={[0, 0.6 * A, 0]} castShadow>
          <boxGeometry args={[1.25 * A, 0.9 * A, 0.55 * A]} />
          <meshStandardMaterial color="#2d3748" roughness={0.5} />
        </mesh>
      </group>

      {/* Arms (Shoulder joints aligned to top of torso) */}
      {[1, -1].map((side) => (
        <group key={side} position={[0.8 * A * side, 6.9 * A, 0]} rotation={[0, 0, side * 0.1]}>
          {/* Upper Arm */}
          <mesh position={[0, -0.75 * A, 0]} castShadow>
            <capsuleGeometry args={[0.18 * A, 1.5 * A, 4, 8]} />
            <meshStandardMaterial color={clothColor} roughness={0.5} />
          </mesh>
          {/* Lower Arm + Hand */}
          <group position={[0, -1.5 * A, 0]}>
            <mesh position={[0, -0.75 * A, 0]} castShadow>
              <capsuleGeometry args={[0.15 * A, 1.5 * A, 4, 8]} />
              <meshStandardMaterial color={skinColor} roughness={0.4} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Legs (4.5A total: 2A + 2A + 0.5A foot) */}
      {[1, -1].map((side) => (
        <group key={side} position={[0.4 * A * side, 4.5 * A, 0]}>
          {/* Thigh (2A) */}
          <mesh position={[0, -1 * A, 0]} castShadow>
            <capsuleGeometry args={[0.25 * A, 2 * A, 4, 8]} />
            <meshStandardMaterial color="#2d3748" roughness={0.5} />
          </mesh>
          {/* Lower Leg (2A) */}
          <group position={[0, -2 * A, 0]}>
            <mesh position={[0, -1 * A, 0]} castShadow>
              <capsuleGeometry args={[0.2 * A, 2 * A, 4, 8]} />
              <meshStandardMaterial color="#2d3748" roughness={0.5} />
            </mesh>
            {/* Foot (0.5A) */}
            <mesh position={[0, -2.1 * A, 0.2 * A]} castShadow>
              <boxGeometry args={[0.35 * A, 0.25 * A, 0.8 * A]} />
              <meshStandardMaterial color="#111111" roughness={0.2} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Direction indicator (Small nose/face focus) */}
      <mesh position={[0, 8.1 * A, 0.25 * A]}>
        <boxGeometry args={[0.02 * A, 0.02 * A, 0.02 * A]} />
        <meshStandardMaterial color="white" />
      </mesh>

      {/* Base Grid Circle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <circleGeometry args={[5, 64]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
    </group>
  );
}

// Scene Controller to report camera state and framing back to React
function SceneStateReporter({ onUpdate, angleRefPart }: { onUpdate: (state: any) => void, angleRefPart: string }) {
  const { camera } = useThree();
  const keys = useRef<Record<string, boolean>>({});

  useEffect(() => {
    const down = (e: KeyboardEvent) => keys.current[e.key.toLowerCase()] = true;
    const up = (e: KeyboardEvent) => keys.current[e.key.toLowerCase()] = false;
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);
  
  useFrame(() => {
    if (camera) {
      const pos = camera.position.clone();
      
      // Calculate relative camera position based on the selected reference part
      const refPart = BODY_PARTS.find(p => p.name === angleRefPart) || BODY_PARTS[0];
      const targetY = refPart.y;
      const refPos = new THREE.Vector3(0, targetY, 0);
      const relCamPos = pos.sub(refPos);
      
      const distance = relCamPos.length();
      const azimuth = Math.atan2(relCamPos.x, relCamPos.z);
      const polar = Math.acos(relCamPos.y / distance);
      
      // Framing Analysis Logic
      const tempVec = new THREE.Vector3();
      const pointsWithHeadroom = [
        { name: "Headroom", y: 8.5 * A },
        ...BODY_PARTS
      ];

      const visibleParts = pointsWithHeadroom.filter(p => {
        tempVec.set(0, p.y, 0);
        tempVec.project(camera);
        // Stricter boundary (0.9 instead of 1.0) to ensure subject isn't compressed against edges
        const margin = 0.95;
        return tempVec.y >= -margin && tempVec.y <= margin && tempVec.x >= -margin && tempVec.x <= margin;
      });

      let framing = "Out of frame";
      let range = "";
      let lowestPart = "";
      
      if (visibleParts.length > 0) {
        // Find visible span
        const vNames = visibleParts.map(p => p.name);
        const topVisible = vNames.includes("Headroom") ? "Head" : vNames[0];
        const bottomVisible = vNames[vNames.length - 1];
        
        range = topVisible === bottomVisible ? topVisible : `${topVisible} to ${bottomVisible}`;
        lowestPart = bottomVisible;

        // Standard cinematography names based on what's visible
        const hasTop = visibleParts.some(p => p.name === "Headroom");
        const hasHead = visibleParts.some(p => p.name === "Head");
        const hasFeet = visibleParts.some(p => p.name === "Feet");
        const hasKnees = visibleParts.some(p => p.name === "Knees");
        const hasHips = visibleParts.some(p => p.name === "Hips");
        const hasWaist = visibleParts.some(p => p.name === "Waist");
        const hasBelly = visibleParts.some(p => p.name === "Belly");
        const hasChest = visibleParts.some(p => p.name === "Chest");

        // Logic adjusted to prioritize "Headroom" check to prevent cutting off the top
        if (hasTop && hasFeet) {
          // Calculate screen height fraction of the subject to distinguish ELS, LS, and FS
          const tempHead = new THREE.Vector3(0, 8.5 * A, 0).project(camera);
          const tempFeet = new THREE.Vector3(0, 0.1 * A, 0).project(camera);
          const screenHeightPercent = Math.abs(tempHead.y - tempFeet.y) / 2;
          
          if (screenHeightPercent < 0.22) {
            framing = "Extreme Long Shot (ELS)";
          } else if (screenHeightPercent < 0.5) {
            framing = "Long Shot (LS)";
          } else {
            framing = "Full Shot";
          }
        }
        else if (hasTop && hasKnees) framing = "Medium Shot";
        else if (hasTop && (hasHips || hasWaist || hasBelly)) framing = "Medium Close-up";
        else if (hasTop && (hasChest || hasHead)) framing = "Close-up";
        else if (hasHead && !hasTop) framing = "Extreme Close-up (Clipped)";
        else if (hasFeet && !hasHead) framing = "Lower Body Shot";
        else framing = "Detail Shot";
      }

      onUpdate({
        x: pos.x, y: pos.y, z: pos.z,
        distance, height: pos.y, azimuth, polar,
        fov: (camera as THREE.PerspectiveCamera).fov,
        framing,
        range,
        lowestPart
      });
    }
  });

  return null;
}

export default function App() {
  const [cameraState, setCameraState] = useState<CameraState & { framing: string, range: string, lowestPart: string }>({
    x: 5,
    y: 1.7,
    z: 5,
    distance: 5,
    height: 1.7,
    azimuth: 0,
    polar: Math.PI / 2,
    fov: 45,
    framing: "Full Body Shot",
    range: "Head to Feet",
    lowestPart: "Feet"
  });
  
  const [focalLength] = useState(50);
  const [copied, setCopied] = useState(false);
  const [sceneKey, setSceneKey] = useState(0);
  const [visibleRangeMode, setVisibleRangeMode] = useState<'range' | 'above'>('above');
  const [angleRefPart, setAngleRefPart] = useState('Head');
  const controlsRef = useRef<any>(null);

  const handleReset = () => {
    setSceneKey(prev => prev + 1);
    setAngleRefPart('Head');
    setVisibleRangeMode('above');
  };

  // Logic to translate 3D coordinates into descriptive prompts
  const analysis = useMemo(() => {
    const { azimuth, polar, framing, range, lowestPart } = cameraState;
    const shotSize = framing;

    let angle = "";
    const polarDegree = (polar * 180) / Math.PI;
    
    if (polarDegree < 15) angle = "Top-down / Bird's Eye";
    else if (polarDegree < 60) angle = "High Angle";
    else if (polarDegree < 89) angle = "Slight High Angle";
    else if (polarDegree > 165) angle = "Worm's-eye View";
    else if (polarDegree > 120) angle = "Low Angle";
    else if (polarDegree > 91) angle = "Slight Low Angle";
    else angle = "Eye Level";

    let position = "";
    const degree = (azimuth * 180) / Math.PI;
    const absDegree = Math.abs(degree);
    
    if (absDegree < 25) {
      position = "Front View";
    } else if (absDegree > 155) {
      position = "Back View";
    } else {
      const facing = degree > 0 ? "Facing Left" : "Facing Right";
      if (absDegree > 65 && absDegree < 115) {
        position = `Side Profile (${facing})`;
      } else if (absDegree >= 25 && absDegree <= 65) {
        position = `Three-quarter Front (${facing})`;
      } else {
        // absDegree is between 115 and 155
        position = `Three-quarter Back (${facing})`;
      }
    }

    const rangeOutput = visibleRangeMode === 'above' && lowestPart ? `Above ${lowestPart}` : range;

    return { shotSize, angle, position, mm: focalLength, range: rangeOutput };
  }, [cameraState, focalLength, visibleRangeMode]);

  const isFullShot = analysis.shotSize === "Full Shot" || analysis.shotSize === "Extreme Long Shot (ELS)" || analysis.shotSize === "Long Shot (LS)";
  const isLocked = false;
  const isHeadVisible = cameraState.range.includes("Head");

  const prevHeadVisible = useRef(isHeadVisible);

  useEffect(() => {
    if (isHeadVisible && !prevHeadVisible.current) {
      setVisibleRangeMode('above');
    } else if (!isHeadVisible && visibleRangeMode === 'above') {
      setVisibleRangeMode('range');
    }
    prevHeadVisible.current = isHeadVisible;
  }, [isHeadVisible, visibleRangeMode]);

  const nanobananaPrompt = `${analysis.shotSize}${analysis.range && !isFullShot ? ` (${analysis.range})` : ""}, ${analysis.angle}, ${analysis.position}, ${analysis.mm}mm focal length, cinematic lighting.`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(nanobananaPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex h-screen w-full bg-[#050505] text-gray-100 font-sans overflow-hidden">
      {/* Left Sidebar */}
      <div className="w-[400px] flex flex-col border-r border-white/5 bg-[#0a0a0a] z-10 shadow-2xl">
        <div className="p-6 border-b border-white/5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-600 rounded-lg">
              <Camera size={20} className="text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">RedRat LensMaster 3D</h1>
          </div>
          <p className="text-xs text-gray-500 uppercase tracking-widest font-semibold">Camera Prompt Workspace</p>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Live Analysis Data */}
          <section className={`rounded-2xl p-5 border transition-all duration-300 ${isLocked ? "bg-black/20 border-white/5 opacity-50 grayscale" : "bg-[#111] border-white/5"} space-y-6`}>
            <h2 className={`text-[10px] font-bold uppercase tracking-widest mb-4 ${isLocked ? "text-gray-700" : "text-gray-500"}`}>Real-time Parameters</h2>
            
            <div className={`space-y-4 ${isLocked ? "pointer-events-none" : ""}`}>
              <div className="flex justify-between items-end border-b border-white/5 pb-2">
                <span className={`text-xs ${isLocked ? "text-gray-700" : "text-gray-400"}`}>Shot Framing</span>
                <span className={`text-sm font-medium ${isLocked ? "text-gray-600" : "text-blue-400"}`}>{cameraState.framing}</span>
              </div>
              
              <div className="space-y-2 border-b border-white/5 pb-3">
                <div className="flex justify-between items-center mb-1">
                  <span className={`text-xs ${isLocked ? "text-gray-700" : "text-gray-400"}`}>Visible Range</span>
                  <div className="flex bg-black/40 rounded-lg p-0.5 border border-white/5">
                    <button 
                      onClick={() => setVisibleRangeMode('above')}
                      disabled={isLocked || isFullShot || !isHeadVisible}
                      className={`px-2 py-1 text-[9px] font-bold uppercase rounded-md transition-all ${isLocked || isFullShot || !isHeadVisible ? 'text-gray-700 cursor-not-allowed' : (visibleRangeMode === 'above' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white')}`}
                    >
                      Above
                    </button>
                    <button 
                      onClick={() => setVisibleRangeMode('range')}
                      disabled={isLocked || isFullShot}
                      className={`px-2 py-1 text-[9px] font-bold uppercase rounded-md transition-all ${isLocked || isFullShot ? 'text-gray-700 cursor-not-allowed' : (visibleRangeMode === 'range' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white')}`}
                    >
                      Range
                    </button>
                  </div>
                </div>
                <div className="flex justify-end">
                  <span className={`text-sm font-medium tracking-tight ${isLocked || isFullShot ? "text-gray-600" : "text-blue-400"}`}>{analysis.range}</span>
                </div>
              </div>

              <div className="space-y-2 border-b border-white/5 pb-3">
                <div className="flex justify-between items-center mb-1">
                  <span className={`text-xs ${isLocked ? "text-gray-700" : "text-gray-400"}`}>Angle</span>
                  <select 
                    value={angleRefPart} 
                    onChange={(e) => setAngleRefPart(e.target.value)}
                    disabled={isLocked}
                    className={`bg-black/40 border border-white/5 text-[9px] font-bold uppercase py-1 px-2 rounded-lg focus:outline-none focus:border-blue-500/50 ${isLocked ? "text-gray-700 border-white/0 cursor-not-allowed" : "text-blue-400"}`}
                  >
                    {BODY_PARTS.map(p => (
                      <option key={p.name} value={p.name} className="bg-[#111]">{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end">
                  <span className={`text-sm font-medium ${isLocked ? "text-gray-600" : "text-blue-400"}`}>{analysis.angle}</span>
                </div>
              </div>

              <div className="flex justify-between items-end pb-1">
                <span className={`text-xs ${isLocked ? "text-gray-700" : "text-gray-400"}`}>Perspective</span>
                <span className={`text-sm font-medium text-right ${isLocked ? "text-gray-600" : "text-blue-400"}`}>{analysis.position}</span>
              </div>
            </div>
          </section>

          {/* Prompt Output */}
          <section className={`transition-all duration-300 ${isLocked ? "opacity-50 grayscale" : ""}`}>
            <div className="flex justify-between items-center mb-3">
              <h2 className={`text-sm font-medium ${isLocked ? "text-gray-700" : "text-gray-400"}`}>Prompt for Nanobanana</h2>
              {!isLocked && (
                <button 
                  onClick={copyToClipboard}
                  className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-400 hover:text-blue-300 transition-colors"
                >
                  {copied ? <span className="text-green-400 uppercase">Copied!</span> : <><Copy size={12} /> Copy Prompt</>}
                </button>
              )}
            </div>
            <div className="relative group">
              <div className={`absolute inset-0 blur-xl transition-all rounded-3xl ${isLocked ? "bg-transparent" : "bg-blue-500/5 group-hover:bg-blue-500/10"}`} />
              <div className={`relative p-5 rounded-2xl min-h-[100px] text-sm leading-relaxed font-mono italic border transition-all ${isLocked ? "bg-black/20 border-white/5 text-gray-700" : "bg-[#151515] border-white/10 text-gray-300"}`}>
                "{nanobananaPrompt}"
              </div>
            </div>
          </section>
        </div>

        <div className="p-6 text-[10px] text-gray-600 uppercase tracking-widest border-t border-white/5 space-y-1">
          <p>Hold Left Click to Rotate • Drag Right Click to Pan</p>
          <p>Scroll to Zoom</p>
        </div>
      </div>

      {/* Right 3D Viewport */}
      <div className="flex-1 relative bg-[#080808]">
        <Loader 
          containerStyles={{ background: 'rgba(0,0,0,0.9)', zIndex: 1000 }}
          innerStyles={{ borderTop: '2px solid #3b82f6' }}
          barStyles={{ background: '#3b82f6' }}
          dataStyles={{ color: '#3b82f6', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }}
          dataInterpolation={(p) => `Loading Scene ${p.toFixed(0)}%`}
        />
        {/* Viewport UI Overlay */}
        <div className="absolute top-6 left-6 z-20 flex gap-4">
           <div className="bg-black/40 backdrop-blur-md border border-white/10 rounded-full px-4 py-2 flex items-center gap-3 shadow-xl">
             <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
             <span className="text-[10px] uppercase font-bold tracking-widest text-gray-200">Live Viewport</span>
           </div>
           
           <div className="bg-black/40 backdrop-blur-md border border-white/10 rounded-full px-4 py-2 flex items-center gap-4 text-gray-400">
             <div className="flex items-center gap-2 border-r border-white/10 pr-4">
               <Maximize size={14} />
               <span className="text-[10px] font-bold">16:9</span>
             </div>
             <div className="flex items-center gap-2">
               <Monitor size={14} />
               <span className="text-[10px] font-bold uppercase">UHD PREVIEW</span>
             </div>
           </div>
        </div>

        <div className="absolute bottom-6 right-6 z-20">
          <div className="p-4 bg-black/60 backdrop-blur-xl border border-white/10 rounded-2xl flex items-center shadow-2xl">
             <button 
               onClick={handleReset}
               className="p-2 hover:bg-white/5 rounded-full transition-colors text-gray-400 hover:text-white flex items-center gap-2"
             >
                <RotateCcw size={16} />
                <span className="text-[10px] font-bold uppercase tracking-widest">Reset Scene</span>
             </button>
          </div>
        </div>

        {/* 3D Canvas */}
        <Canvas 
          key={sceneKey} 
          shadows 
          className="w-full h-full cursor-move"
          gl={{ 
            antialias: true, 
            toneMapping: THREE.ACESFilmicToneMapping,
            outputColorSpace: THREE.SRGBColorSpace 
          }}
          dpr={[1, 2]}
        >
          <React.Suspense fallback={null}>
            <PerspectiveCamera 
              makeDefault 
              fov={FOCAL_LENGTHS.find(f => f.mm === focalLength)?.fov || 45} 
              position={[5, 1.7, 5]} 
            />
            
            <SceneStateReporter onUpdate={setCameraState} angleRefPart={angleRefPart} />
            
            <OrbitControls 
              ref={controlsRef}
              enableDamping 
              dampingFactor={0.05}
              minDistance={0.5}
              maxDistance={50}
              target={[0, 1.75, 0]} // Focus on face
              makeDefault
            />

            <ambientLight intensity={0.5} />
            <hemisphereLight intensity={0.8} color="#ffffff" groundColor="#444444" />
            <spotLight 
              position={[10, 10, 10]} 
              angle={0.15} 
              penumbra={1} 
              intensity={2.0} 
              castShadow 
              shadow-mapSize={[1024, 1024]}
            />
            <pointLight position={[-10, 5, -10]} intensity={1.0} color="#3b82f6" />
            <directionalLight position={[0, 8, 5]} intensity={1.2} castShadow shadow-mapSize={[1024, 1024]} />
            <pointLight position={[5, 2, 5]} intensity={0.5} color="#ffffff" />
            
            <Subject />
            
            <Grid 
              infiniteGrid 
              fadeDistance={25} 
              sectionThickness={1} 
              cellSize={1} 
              sectionSize={5} 
              sectionColor="#1e293b" 
              cellColor="#0f172a" 
            />
            
            <ContactShadows 
              position={[0, 0, 0]} 
              opacity={0.4} 
              scale={20} 
              blur={1.5} 
              far={10} 
            />
            
            <Environment preset="studio" />
          </React.Suspense>
        </Canvas>
      </div>
    </div>
  );
}
