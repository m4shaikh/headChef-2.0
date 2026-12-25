"use client";

import { useState } from "react";
import { Utensils } from "lucide-react";
import { DEFAULT_GRADIENT } from "./exploreConfig";

export default function DishPhoto({
  src,
  alt,
  fallbackGradient = DEFAULT_GRADIENT,
  className = "",
}: {
  src?: string;
  alt: string;
  fallbackGradient?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        aria-label={alt}
        className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${fallbackGradient} ${className}`}
      >
        <Utensils className="h-7 w-7 text-white/35" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}