# Autofocus (default for every short)
Hand-placed DOF focus points go stale when a camera moves. Default: focus on the subject.

world.ts, after placing the actors each frame:
```ts
this.subject = null; let best = -Infinity;
for (const p of st.places) {
  const sc = p.scale ?? 1, head = new THREE.Vector3(p.x, p.y + 1.55 * sc, p.z), ndc = head.clone().project(cam);
  if (ndc.z > 1 || Math.abs(ndc.x) > 0.95 || ndc.y < -1.1 || ndc.y > 1.1) continue;
  const depth = head.clone().sub(cam.position).dot(cam.getWorldDirection(new THREE.Vector3()));
  if (depth < 0.2) continue;
  const score = Math.log(sc / depth) - 1.2 * Math.abs(ndc.x) - 0.6 * Math.abs(ndc.y - 0.15);
  if (score > best) { best = score; this.subject = head; }
}
```
Composition (Bridge.tsx / <Name>.tsx): `if (d.focus) fpt.set(...d.focus(f)); else if (world.subject) fpt.copy(world.subject); else fpt.copy(target);`
Only give a DOF entry an explicit `focus` for prop-only close-ups (no characters in frame).
Composer.tsx must call `adoptCameraSettings(camera)` on every EffectPass each frame (near/far change per shot).
