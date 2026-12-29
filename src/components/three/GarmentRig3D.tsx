"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import * as THREE from "three";

export type LightingMood = "Studio" | "Golden Hour" | "Runway";

export interface GarmentRigProps {
  garment: "HOODIE" | "TEE" | "POLO" | "SWEATSHIRT";
  fit: "OVERSIZED_BOXY" | "REGULAR_UNISEX" | "FITTED_WOMENS";
  colorHex: string;
  frontChest?: string;
  backPrint?: string;
  nickname?: string;
  rollNumber?: string;
  collegeLabel?: string;
  mood?: LightingMood;
  autoRotate?: boolean;
}

function getRelativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return 0.2;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function createDecalTexture(params: {
  title: string;
  subtitle: string;
  inkHex: string;
  bgHex: string;
}): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = params.bgHex;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = params.inkHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 72, 416, 368);

  ctx.fillStyle = params.inkHex;
  ctx.textAlign = "center";
  ctx.font = "bold 36px Georgia, serif";
  ctx.fillText((params.title || "CAMPUSDROP").slice(0, 20).toUpperCase(), 256, 235);

  ctx.font = "20px monospace";
  ctx.fillText((params.subtitle || "ATELIER").slice(0, 26), 256, 290);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function GarmentMesh({
  garment,
  fit,
  colorHex,
  frontChest,
  backPrint,
  nickname,
  collegeLabel,
}: GarmentRigProps) {
  const isLightGarment = getRelativeLuminance(colorHex) > 0.45;
  const inkHex = isLightGarment ? "#11141A" : "#F6F3EC";

  const widthScale = fit === "OVERSIZED_BOXY" ? 1.12 : fit === "FITTED_WOMENS" ? 0.88 : 1.0;
  const hasHood = garment === "HOODIE";
  const isLongSleeve = garment === "HOODIE" || garment === "SWEATSHIRT";

  const frontTex = useMemo(
    () =>
      createDecalTexture({
        title: frontChest || collegeLabel || "CAMPUSDROP",
        subtitle: nickname ? `${nickname} • ARCHIVE` : "SAFE-ZONE UV PRINT",
        inkHex,
        bgHex: colorHex,
      }),
    [frontChest, collegeLabel, nickname, inkHex, colorHex],
  );

  const backTex = useMemo(
    () =>
      createDecalTexture({
        title: backPrint || "EST. 2026",
        subtitle: collegeLabel || "HEAVYWEIGHT",
        inkHex,
        bgHex: colorHex,
      }),
    [backPrint, collegeLabel, inkHex, colorHex],
  );

  return (
    <group position={[0, -0.1, 0]}>
      {/* Torso */}
      <mesh castShadow receiveShadow scale={[widthScale, 1, 1]}>
        <boxGeometry args={[1.45, 1.85, 0.56]} />
        <meshStandardMaterial color={colorHex} roughness={0.82} metalness={0.05} />
      </mesh>

      {/* Front Safe-Zone UV Decal */}
      {frontTex && (
        <mesh position={[0, 0.12, 0.285]} scale={[widthScale, 1, 1]}>
          <planeGeometry args={[0.88, 0.88]} />
          <meshStandardMaterial map={frontTex} roughness={0.75} />
        </mesh>
      )}

      {/* Back Safe-Zone UV Decal */}
      {backTex && (
        <mesh position={[0, 0.12, -0.285]} rotation={[0, Math.PI, 0]} scale={[widthScale, 1, 1]}>
          <planeGeometry args={[0.92, 0.92]} />
          <meshStandardMaterial map={backTex} roughness={0.75} />
        </mesh>
      )}

      {/* Left & Right Sleeves */}
      <mesh
        castShadow
        position={[-0.95 * widthScale, isLongSleeve ? 0.18 : 0.45, 0]}
        rotation={[0, 0, 0.22]}
      >
        <cylinderGeometry args={[0.2, 0.17, isLongSleeve ? 1.35 : 0.65, 20]} />
        <meshStandardMaterial color={colorHex} roughness={0.84} />
      </mesh>
      <mesh
        castShadow
        position={[0.95 * widthScale, isLongSleeve ? 0.18 : 0.45, 0]}
        rotation={[0, 0, -0.22]}
      >
        <cylinderGeometry args={[0.2, 0.17, isLongSleeve ? 1.35 : 0.65, 20]} />
        <meshStandardMaterial color={colorHex} roughness={0.84} />
      </mesh>

      {/* Hood or Ribbed Collar */}
      {hasHood ? (
        <mesh castShadow position={[0, 1.05, -0.08]}>
          <torusGeometry args={[0.34, 0.16, 16, 28]} />
          <meshStandardMaterial color={colorHex} roughness={0.85} />
        </mesh>
      ) : (
        <mesh castShadow position={[0, 0.94, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.28, 0.06, 12, 24]} />
          <meshStandardMaterial color={colorHex} roughness={0.85} />
        </mesh>
      )}
    </group>
  );
}

export function GarmentRig3D(props: GarmentRigProps) {
  const [webglLost, setWebglLost] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    try {
      const testCanvas = document.createElement("canvas");
      const gl = testCanvas.getContext("webgl2") || testCanvas.getContext("webgl");
      if (!gl) setWebglSupported(false);
    } catch {
      setWebglSupported(false);
    }
  }, []);

  const lum = getRelativeLuminance(props.colorHex);
  const lowContrastWarning = lum > 0.35 && lum < 0.55;

  if (!webglSupported || webglLost || reducedMotion) {
    const ink = lum > 0.45 ? "#11141A" : "#F6F3EC";
    return (
      <div
        data-testid="garment-2d-fallback"
        className="flex h-full min-h-[320px] flex-col items-center justify-center p-6 text-center border"
        style={{ backgroundColor: props.colorHex, color: ink, borderColor: "var(--border-subtle)" }}
      >
        <div className="border border-dashed px-6 py-8 space-y-2" style={{ borderColor: ink }}>
          <div className="text-[11px] font-mono uppercase tracking-widest">
            {props.collegeLabel || "CAMPUSDROP"} • {props.garment}
          </div>
          <div className="text-2xl font-serif font-bold">{props.frontChest || "ATELIER CREST"}</div>
          <div className="text-xs font-mono opacity-80">Back: {props.backPrint || "ARCHIVE"}</div>
          {(props.nickname || props.rollNumber) && (
            <div className="text-xs font-mono pt-1">
              {props.nickname} {props.rollNumber}
            </div>
          )}
        </div>
        <span className="mt-3 text-[10px] font-mono uppercase opacity-75">
          {reducedMotion ? "2D Plate (Reduced Motion)" : "2D Editorial Plate"}
        </span>
      </div>
    );
  }

  const mood = props.mood ?? "Studio";
  const keyColor = mood === "Golden Hour" ? "#FCD34D" : mood === "Runway" ? "#E2E8F0" : "#FFFFFF";
  const keyIntensity = mood === "Runway" ? 2.4 : 1.7;

  return (
    <div className="relative h-full min-h-[340px] w-full" data-testid="garment-3d-canvas">
      <Canvas
        shadows
        frameloop={props.autoRotate ? "always" : "demand"}
        camera={{ position: [0, 0.35, 3.8], fov: 40 }}
        onCreated={({ gl }) => {
          const dom = gl.domElement;
          dom.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            setWebglLost(true);
          });
          dom.addEventListener("webglcontextrestored", () => {
            setWebglLost(false);
          });
        }}
      >
        <ambientLight intensity={mood === "Runway" ? 0.35 : 0.65} />
        <directionalLight position={[3, 4, 4]} intensity={keyIntensity} color={keyColor} castShadow />
        <directionalLight position={[-3, 2, -3]} intensity={0.7} color="#C5A059" />
        <GarmentMesh {...props} />
        <ContactShadows position={[0, -1.25, 0]} opacity={0.38} scale={5} blur={2.4} />
        <OrbitControls
          enableZoom={false}
          autoRotate={Boolean(props.autoRotate)}
          autoRotateSpeed={1.4}
          minPolarAngle={Math.PI / 3}
          maxPolarAngle={Math.PI / 1.8}
        />
      </Canvas>
      {lowContrastWarning && (
        <div className="absolute bottom-2 left-2 right-2 bg-amber-950/90 text-amber-100 px-3 py-1.5 text-[11px] font-mono">
          Contrast notice: mid-tone fabric may reduce chest print legibility; high-density puff ink recommended.
        </div>
      )}
    </div>
  );
}
