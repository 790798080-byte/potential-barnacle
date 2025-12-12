import React, { useState, useCallback, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { OrbitControls, Environment, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { AppMode, HandData, PhotoData } from './types';
import HandTracker from './components/HandTracker';
import TreeParticles from './components/TreeParticles';

// Configuration for 24 diverse default images (Polaroid style)
const DEFAULT_PHOTO_CONFIGS = [
  { w: 400, h: 600 }, { w: 500, h: 500 }, { w: 600, h: 400 }, 
  { w: 450, h: 600 }, { w: 400, h: 400 }, { w: 600, h: 450 },
  { w: 400, h: 550 }, { w: 550, h: 400 }, { w: 420, h: 600 },
  { w: 500, h: 520 }, { w: 580, h: 400 }, { w: 400, h: 620 },
  { w: 480, h: 480 }, { w: 620, h: 420 }, { w: 410, h: 590 },
  { w: 590, h: 410 }, { w: 450, h: 450 }, { w: 400, h: 600 },
  { w: 600, h: 400 }, { w: 500, h: 600 }, { w: 600, h: 500 },
  { w: 450, h: 550 }, { w: 550, h: 450 }, { w: 480, h: 600 }
];

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.TREE);
  const [handPos, setHandPos] = useState({ x: 0.5, y: 0.5 });
  const [photos, setPhotos] = useState<PhotoData[]>(() => 
    DEFAULT_PHOTO_CONFIGS.map((cfg, i) => ({
      id: `def-${i}`,
      url: `https://picsum.photos/${cfg.w}/${cfg.h}?random=${i}`,
      ratio: cfg.w / cfg.h
    }))
  );
  const [debugMsg, setDebugMsg] = useState("Waiting for hand...");

  const handleHandUpdate = useCallback((data: HandData) => {
    // State Machine based on gestures
    if (data.gesture === 'FIST') {
      setMode(AppMode.TREE);
      setDebugMsg("FIST DETECTED: Tree Mode");
    } else if (data.gesture === 'OPEN') {
      setMode(AppMode.SCATTER);
      setDebugMsg("OPEN HAND: Scatter Mode");
    } else if (data.gesture === 'UNKNOWN' && mode === AppMode.SCATTER) {
        setDebugMsg("Control view with hand movement");
    }
    
    // Smoothly update hand position or set it directly
    // Using direct set here, interpolation happens in 3D scene
    setHandPos({ x: data.position.x, y: data.position.y });
  }, [mode]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);
      
      // Get image aspect ratio
      const img = new Image();
      img.onload = () => {
        const ratio = img.width / img.height;
        setPhotos(prev => [...prev, { id: `user-${Date.now()}`, url, ratio }]);
      };
      img.src = url;
    }
  };

  return (
    <div className="relative w-full h-screen bg-[#050505] text-white overflow-hidden selection:bg-gold/30">
      
      {/* 3D Scene */}
      <div className="absolute inset-0 z-0">
        <Canvas gl={{ antialias: false, toneMapping: THREE.ReinhardToneMapping, toneMappingExposure: 1.5 }}>
          <PerspectiveCamera makeDefault position={[0, 0, 18]} fov={50} />
          
          <ambientLight intensity={0.5} />
          <pointLight position={[10, 10, 10]} intensity={1} color="#FFD700" />
          <pointLight position={[-10, -5, 5]} intensity={0.5} color="#8B0000" />
          
          <Suspense fallback={null}>
             <TreeParticles mode={mode} photos={photos} handPos={handPos} />
             <Environment preset="city" />
          </Suspense>
          
          <EffectComposer enableNormalPass={false}>
            {/* Updated Bloom for Golden Glow */}
            <Bloom luminanceThreshold={0.8} mipmapBlur intensity={1.2} radius={0.4} />
            <Vignette eskil={false} offset={0.1} darkness={1.1} />
          </EffectComposer>
          
          <OrbitControls 
            enableZoom={true} 
            enablePan={false} 
            // Disable auto rotate if user is interacting in scatter mode, or keep it subtle
            autoRotate={mode === AppMode.SCATTER && false} 
            maxPolarAngle={Math.PI / 1.5}
            minPolarAngle={Math.PI / 3}
          />
        </Canvas>
      </div>

      {/* UI Overlay */}
      <div className="absolute top-0 left-0 w-full p-8 z-10 pointer-events-none flex justify-between items-start">
        <div>
          <h1 className="font-serif text-5xl text-transparent bg-clip-text bg-gradient-to-r from-[#FFD700] via-[#F0E68C] to-[#DAA520] drop-shadow-lg tracking-wider">
            Noel Ciné
          </h1>
          <p className="font-sans text-sm text-gray-400 mt-2 max-w-md tracking-wide">
            A gesture-controlled spatial memory. <br/>
            <span className="text-gold">Fist</span> to coalesce. <span className="text-gold">Open hand</span> to scatter.
          </p>
        </div>
        
        <div className="font-sans text-xs text-right opacity-60">
           <p>{debugMsg}</p>
           <p className="mt-1">Mode: <span className={mode === AppMode.TREE ? "text-green-400" : "text-blue-400"}>{mode}</span></p>
        </div>
      </div>

      {/* Controls */}
      <div className="absolute bottom-8 left-8 z-20 flex gap-4">
        <label className="group cursor-pointer bg-white/10 backdrop-blur-sm border border-white/20 hover:border-[#FFD700] px-6 py-3 rounded-full transition-all duration-300 hover:bg-white/20">
          <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
          <span className="font-serif text-[#F0E68C] group-hover:text-white transition-colors">
            + Add Memory
          </span>
        </label>
        
        <button 
          onClick={() => setMode(m => m === AppMode.TREE ? AppMode.SCATTER : AppMode.TREE)}
          className="md:hidden bg-gold/20 backdrop-blur-sm border border-gold px-6 py-3 rounded-full text-gold font-serif"
        >
          Toggle Mode
        </button>
      </div>

      {/* Hand Tracker */}
      <HandTracker onHandUpdate={handleHandUpdate} />
      
      {/* Cinematic Borders */}
      <div className="absolute top-0 left-0 w-full h-[5vh] bg-gradient-to-b from-black to-transparent z-10 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-full h-[5vh] bg-gradient-to-t from-black to-transparent z-10 pointer-events-none" />
      
    </div>
  );
};

export default App;