// Render quality presets, chosen with Remotion inputProps `{ quality: "draft" | "fast" | "final" }` (default final) and
// `{ captions: false }` to switch the burned-in word captions off (default on).
//   draft: preview for approving timing + shots (render it at --scale 0.5): no lens blur, no bloom, no MSAA, small cards, 1K shadows
//   fast:  quicker final: no MSAA, single-pass lens blur, 4-level bloom, 2K shadows, 3/4-size cards
//   final: the full look: MSAA 4, two-pass lens blur, 6-level bloom, 4K shadows, full-size cards
import { getInputProps } from "remotion";

export type Quality = "draft" | "fast" | "final";
type Props = { quality?: Quality; captions?: boolean };
const props = (): Props => { try { return getInputProps() as Props; } catch { return {}; } };
export const quality = (): Quality => props().quality ?? "final";
export const captionsOn = () => props().captions !== false;
export const Q = () => ({
  draft: { msaa: 0, lens: false, lensPre: false, bloom: false, bloomLevels: 4, shadow: 1024, cardK: 0.5 },
  fast: { msaa: 0, lens: true, lensPre: false, bloom: true, bloomLevels: 4, shadow: 2048, cardK: 0.75 },
  final: { msaa: 4, lens: true, lensPre: true, bloom: true, bloomLevels: 6, shadow: 4096, cardK: 1 },
})[quality()];
