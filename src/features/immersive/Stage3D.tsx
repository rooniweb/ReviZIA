import { CSSProperties, forwardRef, ReactNode, useEffect, useImperativeHandle, useRef } from "react";

const MV_CDN = "https://unpkg.com/@google/model-viewer@3.5.0/dist/model-viewer.min.js";
let mvLoaded = false;
const loadModelViewer = () => {
  if (mvLoaded || typeof document === "undefined") return;
  if (customElements.get("model-viewer")) { mvLoaded = true; return; }
  if (document.querySelector(`script[src="${MV_CDN}"]`)) { mvLoaded = true; return; }
  const s = document.createElement("script");
  s.type = "module";
  s.src = MV_CDN;
  document.head.appendChild(s);
  mvLoaded = true;
};

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          src?: string;
          alt?: string;
          poster?: string;
          "camera-controls"?: boolean | "";
          "auto-rotate"?: boolean | "";
          "shadow-intensity"?: string | number;
          "environment-image"?: string;
          exposure?: string | number;
          "camera-orbit"?: string;
          "field-of-view"?: string;
          "min-camera-orbit"?: string;
          "max-camera-orbit"?: string;
          "interaction-prompt"?: "auto" | "none" | "when-focused";
          ar?: boolean | "";
          loading?: "auto" | "lazy" | "eager";
          reveal?: "auto" | "interaction" | "manual";
        },
        HTMLElement
      >;
    }
  }
}

export type Stage3DHandle = {
  toggleRotate: () => boolean;
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
  screenshot: () => string | null;
  /** Set model-wide transparency (0..1). 1 = opaque, <1 lets you see inside. */
  setTransparency: (alpha: number) => void;
  /** Re-raycast every hotspot onto the currently visible surface. */
  recalibrateHotspots: () => void;
  /** Aim the camera at a specific hotspot (by its slot id, e.g. "ventricule-gauche"). */
  focusHotspot: (slotId: string, opts?: { zoomPct?: number; autoRotate?: boolean }) => void;
  /** Explode meshes outward from center (0 = assembled, 1 = fully separated). */
  setExplode: (factor: number) => void;
};



interface Stage3DProps {
  src: string;
  alt: string;
  poster?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  exposure?: number;
  autoRotate?: boolean;
}

const Stage3D = forwardRef<Stage3DHandle, Stage3DProps>(
  ({ src, alt, poster, className, style, children, exposure = 1.05, autoRotate = true }, ref) => {
    const mvRef = useRef<HTMLElement | null>(null);
    const zoomRef = useRef(100);
    const rotatingRef = useRef(autoRotate);
    // Cache the raycast-derived world position per hotspot so the label stays
    // stuck to the anatomical feature even while the model rotates.
    const pinnedRef = useRef<Record<string, string>>({});
    const baseColorRef = useRef<Map<any, number[]>>(new Map());
    // Explode state: cache each mesh's original local position + its outward
    // direction vector (from the model centroid). We recompute once, then just
    // scale the offset when the factor changes.
    const explodeRef = useRef<{
      built: boolean;
      entries: Array<{ node: any; orig: [number, number, number]; dir: [number, number, number] }>;
      lastFactor: number;
    }>({ built: false, entries: [], lastFactor: 0 });


    useEffect(() => { loadModelViewer(); }, []);

    /** Pin a hotspot to a stable world point. Priority:
     *  1. Explicit `pos3d` (hand-calibrated in labChapters.ts)
     *  2. Cached raycast pin
     *  3. Live raycast at (nx, ny) fraction of the viewport
     *  4. Bounding-box front-face fallback (never disappears) */
    const syncHotspots = (opts?: { forceRaycast?: boolean }) => {
      const el = mvRef.current as any;
      if (!el || typeof el.updateHotspot !== "function") return;
      const center = el.getBoundingBoxCenter?.();
      const dims = el.getDimensions?.();
      if (!center || !dims) return;
      const rect = (el as HTMLElement).getBoundingClientRect();
      const nodes = el.querySelectorAll?.('[slot^="hotspot-"]') as
        | NodeListOf<HTMLElement> | undefined;
      nodes?.forEach((node) => {
        const slot = node.getAttribute("slot") || "";

        // 1. Explicit calibrated position
        const pos3d = node.dataset.pos3d;
        if (pos3d) {
          el.updateHotspot({ name: slot, position: pos3d, normal: "0 0 1" });
          return;
        }
        // 2. Cached raycast pin (unless the caller wants a fresh raycast)
        if (!opts?.forceRaycast && pinnedRef.current[slot]) {
          el.updateHotspot({ name: slot, position: pinnedRef.current[slot], normal: "0 0 1" });
          return;
        }
        const nx = parseFloat(node.dataset.nx ?? "");
        const ny = parseFloat(node.dataset.ny ?? "");
        if (Number.isNaN(nx) || Number.isNaN(ny)) return;

        // 3. Raycast onto the real anatomical surface visible at that
        //    screen fraction — much more precise than a bounding-box guess.
        let placed = false;
        if (typeof el.positionAndNormalFromPoint === "function" && rect.width > 0) {
          const px = nx * rect.width;
          const py = ny * rect.height;
          const hit = el.positionAndNormalFromPoint(px, py);
          if (hit) {
            const { position: p, normal: n } = hit;
            const posStr = `${p.x} ${p.y} ${p.z}`;
            pinnedRef.current[slot] = posStr;
            el.updateHotspot({ name: slot, position: posStr, normal: `${n.x} ${n.y} ${n.z}` });
            placed = true;
          }
        }
        if (!placed) {
          // 4. Fallback: bounding-box front face
          const wx = center.x + (nx - 0.5) * dims.x * 0.9;
          const wy = center.y + (0.5 - ny) * dims.y * 0.9;
          const wz = center.z + dims.z * 0.5 + 0.001;
          el.updateHotspot({ name: slot, position: `${wx} ${wy} ${wz}`, normal: "0 0 1" });
        }
      });
    };

    useEffect(() => {
      const el = mvRef.current;
      if (!el) return;
      rotatingRef.current = autoRotate;
      if (autoRotate) el.setAttribute("auto-rotate", "");
      else el.removeAttribute("auto-rotate");
    }, [autoRotate]);

    // Reset caches when model changes
    useEffect(() => {
      pinnedRef.current = {};
      baseColorRef.current = new Map();
      explodeRef.current = { built: false, entries: [], lastFactor: 0 };

    }, [src]);

    useEffect(() => {
      const el = mvRef.current as any;
      if (!el) return;
      const onLoad = () => {
        // First pass: bounding-box fallback so labels are visible immediately.
        syncHotspots();
        // Second pass: freeze the camera front-facing, then raycast onto the
        // real geometry to lock each label onto the actual anatomical surface.
        const wasRotating = el.hasAttribute("auto-rotate");
        el.removeAttribute("auto-rotate");
        el.cameraOrbit = "0deg 75deg 100%";
        el.jumpCameraToGoal?.();
        setTimeout(() => {
          syncHotspots({ forceRaycast: true });
          if (wasRotating && rotatingRef.current) el.setAttribute("auto-rotate", "");
        }, 280);
      };
      const onResize = () => syncHotspots();
      el.addEventListener("load", onLoad);
      window.addEventListener("resize", onResize);
      const t = window.setTimeout(() => syncHotspots(), 400);
      return () => {
        el.removeEventListener("load", onLoad);
        window.removeEventListener("resize", onResize);
        window.clearTimeout(t);
      };
    }, [src]);

    // Alt+Click calibration: logs pos3d under the pointer.
    useEffect(() => {
      const el = mvRef.current as any;
      if (!el) return;
      const onClick = (e: MouseEvent) => {
        if (!e.altKey || typeof el.positionAndNormalFromPoint !== "function") return;
        const rect = (el as HTMLElement).getBoundingClientRect();
        const hit = el.positionAndNormalFromPoint(e.clientX - rect.left, e.clientY - rect.top);
        if (!hit) { console.warn("[Stage3D] No geometry under pointer"); return; }
        const p = hit.position, n = hit.normal;
        // eslint-disable-next-line no-console
        console.info(
          `[Stage3D calibration] pos3d="${p.x.toFixed(3)} ${p.y.toFixed(3)} ${p.z.toFixed(3)}"  normal="${n.x.toFixed(2)} ${n.y.toFixed(2)} ${n.z.toFixed(2)}"`
        );
      };
      el.addEventListener("click", onClick);
      return () => el.removeEventListener("click", onClick);
    }, [src]);

    const applyZoom = () => {
      const el = mvRef.current as any;
      if (!el) return;
      el.cameraOrbit = `auto auto ${zoomRef.current}%`;
    };

    const applyTransparency = (alpha: number) => {
      const el = mvRef.current as any;
      const materials = el?.model?.materials;
      if (!materials) return;
      const cache = baseColorRef.current;
      materials.forEach((m: any) => {
        try {
          const pbr = m.pbrMetallicRoughness;
          if (!pbr) return;
          if (!cache.has(m)) {
            const base = (pbr.baseColorFactor ? [...pbr.baseColorFactor] : [1, 1, 1, 1]);
            cache.set(m, base);
          }
          const base = cache.get(m)!;
          const a = Math.max(0.05, Math.min(1, alpha));
          pbr.setBaseColorFactor?.([base[0], base[1], base[2], a]);
          m.setAlphaMode?.(a < 0.99 ? "BLEND" : "OPAQUE");
          if (typeof m.setDoubleSided === "function") m.setDoubleSided(a < 0.99);
        } catch { /* per-material tolerance */ }
      });
    };

    /** Access model-viewer's internal three.js scene (private API but stable). */
    const getScene = (): any => {
      const el = mvRef.current as any;
      if (!el) return null;
      const syms = Object.getOwnPropertySymbols(el);
      const sceneSym = syms.find((s) => s.description === "scene" || s.description === "SceneGraph");
      const scene = sceneSym ? el[sceneSym] : el.model?.scene ?? null;
      return scene ?? null;
    };

    const buildExplodeCache = () => {
      const scene = getScene();
      if (!scene?.traverse) return false;
      const meshes: any[] = [];
      // Prefer top-level groupings so parts fly together rather than every
      // triangle separately. Fall back to individual meshes if the model is
      // flat.
      const roots: any[] = [];
      scene.traverse((o: any) => {
        if (o.isMesh || o.isGroup) meshes.push(o);
      });
      // Pick nodes whose parent is the scene root or a top group
      const seen = new Set<any>();
      const isSceneRoot = (n: any) => !n?.parent || n.parent === scene;
      scene.children?.forEach((child: any) => {
        // Walk down until we hit meaningful part groups (2+ children) or a mesh
        const stack = [child];
        while (stack.length) {
          const n = stack.pop();
          if (!n || seen.has(n)) continue;
          seen.add(n);
          const childMeshes = (n.children || []).filter((c: any) => c.isMesh || c.isGroup);
          if (n.isMesh) { roots.push(n); continue; }
          if (childMeshes.length >= 2) {
            childMeshes.forEach((c: any) => roots.push(c));
          } else {
            (n.children || []).forEach((c: any) => stack.push(c));
          }
        }
      });
      const targets = roots.length >= 2 ? roots : meshes.filter((m) => m.isMesh);
      if (targets.length === 0) return false;

      // Compute overall centroid using world positions of each target
      const centers: Array<[number, number, number]> = targets.map((n: any) => {
        try {
          const v = { x: 0, y: 0, z: 0 } as any;
          n.updateWorldMatrix?.(true, false);
          n.getWorldPosition?.(v);
          return [v.x, v.y, v.z];
        } catch { return [n.position?.x || 0, n.position?.y || 0, n.position?.z || 0]; }
      });
      let cx = 0, cy = 0, cz = 0;
      centers.forEach(([x, y, z]) => { cx += x; cy += y; cz += z; });
      cx /= centers.length; cy /= centers.length; cz /= centers.length;

      explodeRef.current.entries = targets.map((n: any, i: number) => {
        const [wx, wy, wz] = centers[i];
        let dx = wx - cx, dy = wy - cy, dz = wz - cz;
        const len = Math.hypot(dx, dy, dz);
        if (len < 1e-4) {
          // Degenerate (mesh at centroid) — spread on a small sphere by index
          const a = i * 2.399;
          dx = Math.cos(a); dy = Math.sin(a * 0.7) * 0.6; dz = Math.sin(a);
        } else {
          dx /= len; dy /= len; dz /= len;
        }
        return {
          node: n,
          orig: [n.position.x, n.position.y, n.position.z],
          dir: [dx, dy, dz],
        };
      });
      explodeRef.current.built = true;
      return true;
    };

    const applyExplode = (factor: number) => {
      const el = mvRef.current as any;
      if (!el) return;
      if (!explodeRef.current.built) {
        if (!buildExplodeCache()) return;
      }
      // Amplitude tuned to model size
      const scene = getScene();
      let amp = 1;
      try {
        const box = scene?.boundingBox;
        if (box) {
          const dx = box.max.x - box.min.x;
          const dy = box.max.y - box.min.y;
          const dz = box.max.z - box.min.z;
          amp = Math.max(dx, dy, dz) * 0.6;
        } else {
          const d = el.getDimensions?.();
          if (d) amp = Math.max(d.x, d.y, d.z) * 0.6;
        }
      } catch { /* keep default */ }
      const f = Math.max(0, Math.min(1, factor));
      explodeRef.current.entries.forEach(({ node, orig, dir }) => {
        node.position.set(
          orig[0] + dir[0] * amp * f,
          orig[1] + dir[1] * amp * f,
          orig[2] + dir[2] * amp * f
        );
      });
      explodeRef.current.lastFactor = f;
      // Nudge model-viewer to re-render (helps when auto-rotate is off)
      try { el.jumpCameraToGoal?.(); } catch { /* noop */ }
    };


    useImperativeHandle(ref, () => ({
      toggleRotate: () => {
        const el = mvRef.current;
        if (!el) return false;
        rotatingRef.current = !rotatingRef.current;
        if (rotatingRef.current) el.setAttribute("auto-rotate", "");
        else el.removeAttribute("auto-rotate");
        return rotatingRef.current;
      },
      zoomIn: () => { zoomRef.current = Math.max(20, zoomRef.current - 15); applyZoom(); },
      zoomOut: () => { zoomRef.current = Math.min(180, zoomRef.current + 15); applyZoom(); },
      reset: () => {
        zoomRef.current = 100;
        const el = mvRef.current as any;
        if (!el) return;
        el.cameraOrbit = "0deg 75deg 100%";
        el.resetTurntableRotation?.();
        el.jumpCameraToGoal?.();
        requestAnimationFrame(() => syncHotspots({ forceRaycast: true }));
      },
      screenshot: () => {
        const el = mvRef.current as any;
        if (!el?.toDataURL) return null;
        try { return el.toDataURL("image/png"); } catch { return null; }
      },
      setTransparency: applyTransparency,
      recalibrateHotspots: () => syncHotspots({ forceRaycast: true }),
      focusHotspot: (slotId, opts) => {
        const el = mvRef.current as any;
        if (!el) return;
        // Find the pinned position for that hotspot (falls back to explicit pos3d attr).
        const node = el.querySelector?.(`[slot="hotspot-${slotId}"]`) as HTMLElement | null;
        const pos =
          pinnedRef.current[`hotspot-${slotId}`] ||
          node?.dataset?.pos3d ||
          null;
        if (opts?.autoRotate === false) el.removeAttribute("auto-rotate");
        if (pos) el.cameraTarget = pos;
        const zoom = Math.max(20, Math.min(180, opts?.zoomPct ?? 55));
        zoomRef.current = zoom;
        el.cameraOrbit = `auto auto ${zoom}%`;
        el.jumpCameraToGoal?.();
      },
      setExplode: applyExplode,
    }));


    return (
      <model-viewer
        ref={mvRef as any}
        src={src}
        alt={alt}
        poster={poster}
        camera-controls=""
        shadow-intensity="1"
        exposure={String(exposure)}
        loading="lazy"
        reveal="auto"
        interaction-prompt="none"
        min-camera-orbit="auto auto 5%"
        max-camera-orbit="auto auto 200%"
        className={className}
        style={{ width: "100%", height: "100%", background: "transparent", ...style }}
      >
        {children}
      </model-viewer>
    );
  }
);
Stage3D.displayName = "Stage3D";

export default Stage3D;
