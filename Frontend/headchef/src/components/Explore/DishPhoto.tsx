"use client";

import { useEffect, useState } from "react";
import { Utensils } from "lucide-react";

const DEFAULT_GRADIENT = "from-stone-800/85 via-amber-950/75 to-stone-700/80";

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

  useEffect(() => {
    setFailed(false);
  }, [src]);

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