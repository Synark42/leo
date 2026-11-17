"use client";
import { useEffect, useRef, useState, useId } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import "./immersive-scene.css";
import type { WorldKind } from "../../lib/leo-world";
type SceneApi = {
  reset: () => void;
  turn: (n: number) => void;
  wake: () => void;
};
export default function ImmersiveScene({
  kind = "explorer",
  className = "",
  paused = false,
}: {
  kind?: WorldKind;
  className?: string;
  paused?: boolean;
}) {
  const gradientId = useId().replaceAll(":", "");
  const root = useRef<HTMLDivElement>(null),
    host = useRef<HTMLDivElement>(null),
    api = useRef<SceneApi | null>(null),
    pauseRef = useRef(paused);
  const [seen, setSeen] = useState(false),
    [allowed, setAllowed] = useState(false),
    [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false),
    [still, setStill] = useState(false),
    [globalPaused, setGlobalPaused] = useState(false),
    [reduced, setReduced] = useState(false);
  useEffect(() => {
    pauseRef.current = paused || still || reduced || globalPaused;
    api.current?.wake();
  }, [paused, still, reduced, globalPaused]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      setReduced(media.matches);
      const connection = (
        navigator as Navigator & { connection?: { saveData?: boolean } }
      ).connection;
      setAllowed(!media.matches && !connection?.saveData);
    };
    const globalChange = () => {
      let value = document.documentElement.dataset.motionPaused;
      try {
        value ??= String(
          localStorage.getItem("leo-public-motion") === "paused",
        );
      } catch {}
      setGlobalPaused(value === "true");
    };
    globalChange();
    window.addEventListener("leo-motion-change", globalChange);
    change();
    media.addEventListener("change", change);
    const observer = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    if (root.current) observer.observe(root.current);
    return () => {
      observer.disconnect();
      window.removeEventListener("leo-motion-change", globalChange);
      media.removeEventListener("change", change);
    };
  }, []);
  useEffect(() => {
    if (!seen || !allowed || !host.current) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    setReady(false);
    setFailed(false);
    (async () => {
      const [THREE, { createLeoWorld }, { RoomEnvironment }] =
        await Promise.all([
          import("three"),
          import("../../lib/leo-world"),
          import("three/addons/environments/RoomEnvironment.js"),
        ]);
      if (cancelled || !host.current) return;
      const container = host.current;
      const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: window.innerWidth > 700,
        powerPreference: "low-power",
      });
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, window.innerWidth < 700 ? 1 : 1.5),
      );
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.35;
      renderer.domElement.setAttribute("aria-hidden", "true");
      container.appendChild(renderer.domElement);
      dispose = () => {
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };
      const scene = new THREE.Scene(),
        camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
      camera.position.set(6, 5.2, 8);
      camera.lookAt(0, 0, 0);
      const environmentRoom = new RoomEnvironment();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const environment = pmrem.fromScene(environmentRoom, 0.04);
      scene.environment = environment.texture;
      environmentRoom.dispose();
      pmrem.dispose();
      scene.add(new THREE.HemisphereLight("#fff4da", "#37534b", 2.2));
      const key = new THREE.DirectionalLight("#ffe0ac", 5);
      key.position.set(3, 7, 5);
      scene.add(key);
      const rim = new THREE.DirectionalLight("#b7e1db", 3);
      rim.position.set(-5, 3, -3);
      scene.add(rim);
      const front = new THREE.DirectionalLight("#fff4df", 1.5);
      front.position.set(0, 2, 7);
      scene.add(front);
      const world = createLeoWorld(kind);
      scene.add(world.root);
      let contextLost = false;
      let visible = true,
        frame = 0,
        last = 0,
        elapsed = 0,
        yaw = -0.25,
        targetYaw = -0.25,
        pitch = 0,
        targetPitch = 0;
      let drag: { x: number; y: number; yaw: number; pitch: number } | null =
        null;
      function render(time: number) {
        frame = 0;
        if (cancelled || contextLost || !visible || document.hidden) return;
        const dt = last ? Math.min((time - last) / 1000, 0.05) : 0;
        last = time;
        if (!pauseRef.current && !drag) elapsed += dt;
        const moving = !pauseRef.current;
        const auto = moving && !drag ? Math.sin(elapsed * 0.17) * 0.09 : 0;
        yaw += (targetYaw - yaw) * 0.12;
        pitch += (targetPitch - pitch) * 0.12;
        world.root.rotation.y = yaw + auto;
        world.root.rotation.x = pitch;
        if (moving) world.root.position.y = Math.sin(elapsed * 0.7) * 0.045;
        world.animate(elapsed);
        renderer.render(scene, camera);
        if (
          moving ||
          Math.abs(targetYaw - yaw) > 0.001 ||
          Math.abs(targetPitch - pitch) > 0.001
        )
          frame = requestAnimationFrame(render);
      }
      const request = () => {
        if (!frame && !cancelled && !contextLost)
          frame = requestAnimationFrame(render);
      };
      const resize = new ResizeObserver(() => {
        const { width, height } = container.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        request();
      });
      resize.observe(container);
      const visibility = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        last = 0;
        if (visible) request();
        else {
          cancelAnimationFrame(frame);
          frame = 0;
        }
      });
      visibility.observe(container);
      const pageVisibility = () => {
        last = 0;
        if (document.hidden) {
          cancelAnimationFrame(frame);
          frame = 0;
        } else request();
      };
      document.addEventListener("visibilitychange", pageVisibility);
      const down = (e: PointerEvent) => {
        drag = {
          x: e.clientX,
          y: e.clientY,
          yaw: targetYaw,
          pitch: targetPitch,
        };
        container.setPointerCapture(e.pointerId);
      };
      const move = (e: PointerEvent) => {
        if (!drag) return;
        targetYaw = drag.yaw + (e.clientX - drag.x) * 0.008;
        targetPitch = Math.max(
          -0.2,
          Math.min(0.35, drag.pitch + (e.clientY - drag.y) * 0.003),
        );
        request();
      };
      const up = () => {
        drag = null;
        request();
      };
      container.addEventListener("pointerdown", down);
      container.addEventListener("pointermove", move);
      container.addEventListener("pointerup", up);
      container.addEventListener("pointercancel", up);
      container.addEventListener("lostpointercapture", up);
      const lost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
        setFailed(true);
        setReady(false);
        visible = false;
        cancelAnimationFrame(frame);
        frame = 0;
      };
      renderer.domElement.addEventListener("webglcontextlost", lost);
      api.current = {
        wake: request,
        reset: () => {
          targetYaw = -0.25;
          targetPitch = 0;
          request();
        },
        turn: (n) => {
          targetYaw += n;
          request();
        },
      };
      request();
      setReady(true);

      dispose = () => {
        cancelAnimationFrame(frame);
        visibility.disconnect();
        resize.disconnect();
        document.removeEventListener("visibilitychange", pageVisibility);
        container.removeEventListener("pointerdown", down);
        container.removeEventListener("pointermove", move);
        container.removeEventListener("pointerup", up);
        container.removeEventListener("pointercancel", up);
        container.removeEventListener("lostpointercapture", up);
        renderer.domElement.removeEventListener("webglcontextlost", lost);
        const geometries = new Set<import("three").BufferGeometry>(),
          materials = new Set<import("three").Material>(),
          textures = new Set<import("three").Texture>();
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            geometries.add(obj.geometry);
            for (const mat of Array.isArray(obj.material)
              ? obj.material
              : [obj.material]) {
              materials.add(mat);
              for (const v of Object.values(mat))
                if (v instanceof THREE.Texture) textures.add(v);
            }
          }
        });
        environment.dispose();
        textures.forEach((t) => t.dispose());
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
        api.current = null;
      };
    })().catch(() => {
      dispose?.();
      dispose = undefined;
      if (!cancelled) {
        setFailed(true);
        setReady(false);
      }
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [kind, seen, allowed]);
  return (
    <div
      ref={root}
      className={`immersive-scene scene-${kind} ${ready ? "is-ready" : ""} ${className}`}
      role="group"
      aria-label={
        kind === "celebration"
          ? "Interactive 3D celebration garden"
          : "Interactive 3D explorer landscape"
      }
    >
      <div className="scene-aura" />
      {!ready && (
        <div className="scene-poster" aria-hidden="true">
          <svg viewBox="0 0 600 500">
            <defs>
              <linearGradient id={`rock-${gradientId}`} x2="0" y2="1">
                <stop stopColor="#71816b" />
                <stop offset="1" stopColor="#243d36" />
              </linearGradient>
            </defs>
            <ellipse
              cx="300"
              cy="410"
              rx="195"
              ry="30"
              fill="#000"
              opacity=".1"
            />
            <path
              d="M100 305 195 250 310 270 405 235 500 300 430 375 300 408 165 365Z"
              fill={`url(#rock-${gradientId})`}
            />
            <path
              d="m100 305 95-55 115 20 95-35 95 65-103 51-109 17-123-30Z"
              fill="#698165"
            />
            <path
              d="m145 280 84-130 105 135 55-88 85 92-153 48Z"
              fill="#819184"
            />
            <path d="m199 197 30-47 36 46-26-9-14 12Z" fill="#f2eddb" />
            <ellipse cx="310" cy="315" rx="80" ry="48" fill="#c6a36b" />
            <ellipse cx="310" cy="307" rx="68" ry="39" fill="#173b32" />
            <path d="m310 275 10 33-10 21-9-22Z" fill="#e8a176" />
            <text
              x="310"
              y="330"
              textAnchor="middle"
              fill="#ead5ac"
              fontSize="21"
              fontFamily="Georgia"
            >
              leo
            </text>
          </svg>
        </div>
      )}
      <div
        ref={host}
        className="scene-canvas"
        onKeyDown={(e) => {
          if (!["ArrowLeft", "ArrowRight", "Home"].includes(e.key)) return;
          e.preventDefault();
          if (e.key === "Home") api.current?.reset();
          else api.current?.turn(e.key === "ArrowLeft" ? -0.2 : 0.2);
        }}
        tabIndex={ready ? 0 : -1}
        aria-label="Drag to rotate the 3D model. Use left and right arrows, or Home to reset."
      />
      <div className="scene-bottom">
        <span className="scene-caption">
          {failed
            ? "A QUIETER VIEW"
            : ready
              ? "DRAG TO DISCOVER · ORIGINAL LEO 3D"
              : "A LITTLE WORLD OF POSSIBILITY"}
        </span>
        {ready ? (
          <div className="scene-controls">
            <button
              aria-label="Rotate scene left"
              onClick={() => api.current?.turn(-0.25)}
            >
              <ArrowLeft size={13} />
            </button>
            <button
              aria-label={still ? "Play scene motion" : "Pause scene motion"}
              aria-pressed={still || globalPaused}
              disabled={globalPaused || reduced}
              onClick={() => setStill((p) => !p)}
            >
              {still ? <Play size={13} /> : <Pause size={13} />}
            </button>
            <button
              aria-label="Reset 3D view"
              onClick={() => api.current?.reset()}
            >
              <RotateCcw size={13} />
            </button>
            <button
              aria-label="Rotate scene right"
              onClick={() => api.current?.turn(0.25)}
            >
              <ArrowRight size={13} />
            </button>
          </div>
        ) : (
          !failed && (
            <button
              className="scene-enable"
              onClick={() => setAllowed(true)}
              disabled={allowed}
            >
              <Box size={13} />
              {allowed ? "Preparing 3D…" : "Explore in 3D"}
            </button>
          )
        )}
      </div>
    </div>
  );
}
