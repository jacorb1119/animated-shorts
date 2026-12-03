// Minimal replacement for @react-three/postprocessing's <EffectComposer>: drives postprocessing directly
// so the composite is drawn synchronously inside R3F's advance() (Remotion renders with frameloop "never").
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer as PPComposer, EffectPass, RenderPass, Pass, Effect, EffectAttribute } from "postprocessing";

export const Composer: React.FC<{ items: (Pass | Effect)[]; multisampling?: number }> = ({ items, multisampling = 0 }) => {
  const { gl, scene, camera, size } = useThree();
  const composer = useMemo(() => {
    const c = new PPComposer(gl, { multisampling, frameBufferType: THREE.HalfFloatType });
    c.addPass(new RenderPass(scene, camera));
    // consecutive Effects merge into one EffectPass; Passes stand alone
    let run: Effect[] = [];
    const flush = () => { if (run.length) { c.addPass(new EffectPass(camera, ...run)); run = []; } };
    for (const it of items) {
      if (it instanceof Effect) {
        if (it.getAttributes() & EffectAttribute.CONVOLUTION) { flush(); c.addPass(new EffectPass(camera, it)); } else run.push(it);
      } else { flush(); c.addPass(it); }
    }
    flush();
    return c;
  }, [gl, scene, camera, items, multisampling]);
  useLayoutEffect(() => { composer.setSize(size.width, size.height); }, [composer, size]);
  useLayoutEffect(() => () => { composer.removeAllPasses(); }, [composer]);
  useFrame((_, dt) => {
    gl.autoClear = true;
    // the camera's near/far change per shot (tiny interiors use a close near plane): effects that read depth
    // (lens blur) must decode it with the CURRENT values, or every distance comes out wrong and nothing is in focus
    for (const p of composer.passes) if (p instanceof EffectPass) (p.fullscreenMaterial as unknown as { adoptCameraSettings: (c: THREE.Camera) => void }).adoptCameraSettings(camera);
    composer.render(dt);
  }, 1);
  return null;
};
