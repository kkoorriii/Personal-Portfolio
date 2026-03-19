"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Text, RoundedBox, Environment, Center } from "@react-three/drei";
import { useRef, useState } from "react";
import * as THREE from "three";

const LOCK_COLOR = "#5e7987";

/* =========================
  SOUND GENERATOR
========================= */
// We use the browser's native AudioContext to synthesize a click sound. 
// This means you don't need to download any .mp3 files for this to work!
const playClick = () => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    // Creates a quick, low mechanical "thud/click"
    osc.type = "sine";
    osc.frequency.setValueAtTime(600, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.03);

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.03);

    osc.start();
    osc.stop(ctx.currentTime + 0.03);
  } catch (e) {
    // Silently fail if audio context is blocked before user interaction
  }
};

/* =========================
  LOCK BODY
========================= */
function LockBody() {
  return (
    <group>
      <RoundedBox
        args={[2.8, 2.4, 1.4]}
        radius={0.15}
        smoothness={2}
        position={[0, 0, 0]}
      >
        <meshStandardMaterial color={LOCK_COLOR} roughness={0.4} metalness={0.3} />
      </RoundedBox>

      <mesh position={[0, 0, 0.69]}>
        <boxGeometry args={[2.3, 1.2, 0.05]} />
        <meshStandardMaterial color="#0a0a0a" roughness={0.8} />
      </mesh>

      <mesh position={[-1.25, 0, 0.71]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.08, 0.15, 3]} />
        <meshStandardMaterial color="#b25c57" roughness={0.9} metalness={0} />
      </mesh>

      <group position={[0, 1.2, 0]}>
        <mesh position={[0, 0.6, 0]}>
          <torusGeometry args={[0.8, 0.25, 32, 64, Math.PI]} />
          <meshStandardMaterial color={LOCK_COLOR} roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[-0.8, 0.3, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 0.6, 32]} />
          <meshStandardMaterial color={LOCK_COLOR} roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[0.8, 0.3, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 0.6, 32]} />
          <meshStandardMaterial color={LOCK_COLOR} roughness={0.4} metalness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

/* =========================
  DIAL
========================= */
function Dial({
  position = [0, 0, 1],
  controls,
}: {
  position?: [number, number, number];
  controls: any;
}) {
  const groupRef = useRef<THREE.Group>(null!);
  const [isDragging, setIsDragging] = useState(false);
  const targetRotation = useRef(0);
  const currentNotch = useRef(0);

  useFrame((_, delta) => {
    if (groupRef.current) {
      // Smooth snapping logic
      if (!isDragging) {
        groupRef.current.rotation.x = THREE.MathUtils.lerp(
          groupRef.current.rotation.x,
          targetRotation.current,
          15 * delta
        );
      }

      // Check if we crossed a notch (36 degrees) to play a click sound
      const step = (Math.PI * 2) / 10;
      const notch = Math.round(groupRef.current.rotation.x / step);
      if (notch !== currentNotch.current) {
        currentNotch.current = notch;
        playClick(); // Trigger the sound!
      }
    }
  });

  return (
    <group
      position={position}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (controls.current) controls.current.enabled = false;
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        setIsDragging(true);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        if (controls.current) controls.current.enabled = true;
        (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
        setIsDragging(false);

        const step = (Math.PI * 2) / 10;
        const currentRotation = groupRef.current.rotation.x;
        targetRotation.current = Math.round(currentRotation / step) * step;
      }}
      onPointerMove={(e) => {
        if (isDragging && e.buttons === 1) {
          groupRef.current.rotation.x += e.movementY * 0.015;
        }
      }}
    >
      <group ref={groupRef}>
        {/* Wheel core */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.4, 0.4, 0.45, 64]} />
          <meshStandardMaterial color="#230903" roughness={0.5} metalness={0.2} />
        </mesh>

        {/* Numbers and Grooves */}
        {Array.from({ length: 10 }).map((_, i) => {
          const angle = (i / 10) * Math.PI * 2;
          
          // Calculate halfway between this number and the next for the indent
          const indentAngle = angle + (Math.PI / 10); 

          return (
            <group key={i}>
              {/* The Number */}
              <Text
                // We moved it out slightly (0.402) so it doesn't clip with the curve
                position={[0, Math.sin(angle) * 0.402, Math.cos(angle) * 0.402]}
                rotation={[angle, 0, 0]}
                fontSize={0.22}
                color="#f7efc9"
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
                // This is the magic property! A negative radius curves it backwards around the dial
                curveRadius={-0.4} 
              >
                {i}
              </Text>

              {/* The Groove/Indent */}
              <mesh
                // Sunk slightly into the cylinder (radius 0.39 instead of 0.4)
                position={[0, Math.sin(indentAngle) * 0.39, Math.cos(indentAngle) * 0.39]}
                rotation={[indentAngle, 0, 0]}
              >
                {/* Width 0.46 (slightly wider than dial), Height 0.04 (gap width), Depth 0.04 (how deep it cuts) */}
                <boxGeometry args={[0.46, 0.04, 0.04]} />
                <meshStandardMaterial color="#110401" roughness={0.9} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/* =========================
  MAIN PAGE
========================= */
export default function Home() {
  const controls = useRef<any>();

  return (
    <div className="h-screen bg-[#050505]">
      <Canvas camera={{ position: [0, 1, 9], fov: 45 }}>
        <Environment preset="city" />
        
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 10, 5]} intensity={1.2} />
        <pointLight position={[-5, 5, -5]} intensity={0.5} />

        <Center>
          <LockBody />
          <Dial controls={controls} position={[-0.7, 0, 0.65]} />
          <Dial controls={controls} position={[0, 0, 0.65]} />
          <Dial controls={controls} position={[0.7, 0, 0.65]} />
        </Center>

        <OrbitControls 
          ref={controls} 
          enableZoom={true} 
          minPolarAngle={Math.PI / 4} 
          maxPolarAngle={Math.PI / 1.5} 
        />
      </Canvas>
    </div>
  );
}