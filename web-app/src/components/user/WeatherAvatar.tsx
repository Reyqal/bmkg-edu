"use client";

import {
  Cloud,
  CloudRain,
  Radar,
  Rainbow,
  Sun,
  Wind,
} from "lucide-react";
import { WEATHER_AVATARS, type WeatherAvatarId } from "@/lib/peserta-service";

interface Props {
  avatarId: WeatherAvatarId;
  size?: "sm" | "md" | "lg";
}

export default function WeatherAvatar({ avatarId, size = "md" }: Props) {
  const meta =
    WEATHER_AVATARS.find((a) => a.id === avatarId) ?? WEATHER_AVATARS[0];

  const boxClass =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
        ? "h-16 w-16"
        : "h-11 w-11";
  const iconClass =
    size === "sm"
      ? "h-4 w-4"
      : size === "lg"
        ? "h-8 w-8"
        : "h-5 w-5";

  const Icon =
    avatarId === "cloud"
      ? Cloud
      : avatarId === "rain"
        ? CloudRain
        : avatarId === "wind"
          ? Wind
          : avatarId === "rainbow"
            ? Rainbow
            : avatarId === "radar"
              ? Radar
              : Sun;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 border-bmkg-brown ${meta.bg} ${boxClass}`}
      title={meta.label}
    >
      <Icon className={`${iconClass} text-bmkg-brown`} />
    </span>
  );
}
