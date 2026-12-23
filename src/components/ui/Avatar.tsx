"use client";
import { useState } from "react";
import { initials } from "@/lib/format";

type Props = { user: { name: string; email?: string; avatar_hue: number; avatar_url?: string | null }; size?: number };

/** Foto da conta Google; sem foto (ou se ela não carregar), as iniciais. */
export function Avatar({ user, size = 34 }: Props) {
  const [broken, setBroken] = useState<string | null>(null);
  const src = user.avatar_url && user.avatar_url !== broken ? user.avatar_url : null;
  return <span style={{ width: size, height: size, flexShrink: 0, borderRadius: "50%", overflow: "hidden", display: "grid", placeItems: "center", fontSize: size * .36, fontWeight: 700, color: "#fff", background: `linear-gradient(135deg, hsl(${user.avatar_hue} 75% 55%), hsl(${(user.avatar_hue + 40) % 360} 70% 40%))`, boxShadow: "0 0 0 2px rgba(255,255,255,.08)" }}>
    {src
      // eslint-disable-next-line @next/next/no-img-element
      ? <img src={src} alt="" width={size} height={size} referrerPolicy="no-referrer" onError={() => setBroken(src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      : initials(user.name, user.email)}
  </span>;
}
