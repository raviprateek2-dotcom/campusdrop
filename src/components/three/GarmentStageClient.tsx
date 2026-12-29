"use client";

import React from "react";
import dynamic from "next/dynamic";
import type { GarmentRigProps } from "./GarmentRig3D";

const LazyGarmentRig3D = dynamic(
  () => import("./GarmentRig3D").then((m) => m.GarmentRig3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[340px] items-center justify-center elevated-surface text-xs font-mono">
        Loading 3D Atelier Rig...
      </div>
    ),
  },
);

export function GarmentStageClient(props: GarmentRigProps) {
  return <LazyGarmentRig3D {...props} />;
}
