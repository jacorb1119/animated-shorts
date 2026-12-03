// Burned-in word-pop captions (default ON; inputProps `{ captions: false }` turns them off): 1-2 words at a time in
// sentence case, centred at y = 1350 of the 1080 x 1920 frame, ExtraBold white with a 6 px black outline and a soft
// drop shadow, popping 1.12x -> 1.00x over 3 frames as each group starts. Groups come from captionData.ts (not "captions.ts": Windows ignores case and it would clash with a Captions.tsx), which
// scripts/make_captions.py writes from the voice's words.json.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CAPTIONS } from "./captionData";
import { captionsOn } from "./quality";

export const Captions: React.FC = () => {
  const f = useCurrentFrame();
  if (!captionsOn()) return null;
  const c = CAPTIONS.find((g) => f >= g.a && f < g.b);
  if (!c) return null;
  const k = Math.min(1, (f - c.a) / 3), s = 1.12 - 0.12 * k;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1350, transform: `translateY(-50%) scale(${s})`, textAlign: "center",
        fontFamily: '"Montserrat", "Arial Black", "DejaVu Sans", "Helvetica Neue", Arial, sans-serif', fontWeight: 900, fontSize: 64, lineHeight: 1.1,
        color: "#ffffff", WebkitTextStroke: "12px #000000", paintOrder: "stroke fill", textShadow: "0 4px 6px rgba(0,0,0,0.45)", whiteSpace: "nowrap",
        letterSpacing: 0.5 }}>
        {c.text}
      </div>
    </AbsoluteFill>
  );
};
