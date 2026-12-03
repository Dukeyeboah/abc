import { useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Group, MathUtils, Vector3 } from "three";
import type { Filter } from "../content";
import { floatingItems } from "./FloatingProjects";
import type { CardProps, FloatingItem } from "./FloatingProjects";
import type { Anchor } from "./scatter-layout";

type SceneProps = {
  layout: Anchor[];
  active: string | null;
  running: boolean;
  filter: Filter;
  cardProps: (item: FloatingItem) => CardProps;
  elements: Map<string, HTMLDivElement>;
};
const CAMERA_DISTANCE = 12;
const DISTANCE_FACTOR = 4;

function SpatialCard({
  anchor,
  activeAnchor,
  active,
  hasActive,
  running,
  card,
  elements,
}: {
  elements: Map<string, HTMLDivElement>;
  anchor: Anchor;
  activeAnchor?: Anchor;
  active: boolean;
  hasActive: boolean;
  running: boolean;
  card: CardProps;
}) {
  const group = useRef<Group>(null);
  const { viewport, size, invalidate, camera } = useThree();
  const projected = useRef(new Vector3());
  const elapsed = useRef(0);
  const placed = useRef(false);
  useFrame((_, delta) => {
    if (!group.current) return;
    // Local time stops for the selected card, so its pose never jumps on release.
    if (running && !active) elapsed.current += Math.min(delta, 0.05);
    const t = elapsed.current,
      phase = anchor.phase;
    const driftX = Math.sin(t * 0.23 + phase) * 0.17;
    const driftY = Math.cos(t * 0.31 + phase) * 0.13;
    let x = (anchor.x - 0.5) * viewport.width + driftX;
    let y = (0.5 - anchor.y) * viewport.height + driftY;
    let z = anchor.z + Math.sin(t * 0.19 + phase) * 0.4;
    if (hasActive && !active && activeAnchor) {
      const dx = anchor.x - activeAnchor.x,
        dy = anchor.y - activeAnchor.y;
      const distance = Math.max(0.12, Math.hypot(dx, dy));
      const push = Math.max(0, 0.55 - distance) * 0.18;
      x += (dx / distance) * push;
      y -= (dy / distance) * push;
      z -= 0.3;
    }
    x = MathUtils.clamp(x, -viewport.width * 0.41, viewport.width * 0.41);
    if (active) {
      z = 1.4;
      // Keep the enlarged card and its action label inside the scene edges.
      x = MathUtils.clamp(x, -viewport.width * 0.34, viewport.width * 0.34);
      y = MathUtils.clamp(y, -viewport.height * 0.30, viewport.height * 0.30);
    }
    const width = Math.max(90, size.width * anchor.width);
    const pixelScale = viewport.width / size.width;
    const scale = pixelScale * (400 / DISTANCE_FACTOR) * (active ? 1.24 : 1);
    const smoothing = placed.current ? 1 - Math.exp(-delta * 1.9) : 1;
    group.current.position.x = MathUtils.lerp(
      group.current.position.x,
      x,
      smoothing,
    );
    group.current.position.y = MathUtils.lerp(
      group.current.position.y,
      y,
      smoothing,
    );
    group.current.position.z = MathUtils.lerp(
      group.current.position.z,
      z,
      smoothing,
    );
    group.current.scale.setScalar(
      MathUtils.lerp(group.current.scale.x, scale, smoothing),
    );
    const unsettled =
      Math.abs(group.current.position.x - x) +
      Math.abs(group.current.position.y - y) +
      Math.abs(group.current.position.z - z) +
      Math.abs(group.current.scale.x - scale);
    if (!running && unsettled > 0.002) invalidate();
    const element = elements.get(card.item.id);
    if (element) {
      projected.current.copy(group.current.position).project(camera);
      const screenX = (projected.current.x * 0.5 + 0.5) * size.width;
      const screenY = (-projected.current.y * 0.5 + 0.5) * size.height;
      const depthScale =
        CAMERA_DISTANCE / (CAMERA_DISTANCE - group.current.position.z);
      const displayScale =
        (group.current.scale.x / (pixelScale * (400 / DISTANCE_FACTOR))) *
        depthScale;
      element.style.width = `${width}px`;
      element.style.setProperty("--card-ratio", String(anchor.ratio));
      element.style.transform = `translate3d(${screenX}px,${screenY}px,0) translate(-50%,-50%) scale(${displayScale})`;
      element.style.zIndex = String(
        active ? 100 : Math.round(40 + group.current.position.z * 10),
      );
      element.style.visibility = "visible";
    }
    placed.current = true;
  });
  return <group ref={group} />;
}

export default function SpatialScene({
  layout,
  active,
  running,
  cardProps,
  elements,
}: SceneProps) {
  const activeIndex = floatingItems.findIndex((item) => item.id === active);
  return (
    <Canvas
      camera={{
        position: [0, 0, CAMERA_DISTANCE],
        fov: 40,
        near: 0.1,
        far: 30,
      }}
      dpr={[1, 1.5]}
      frameloop={running ? "always" : "demand"}
      gl={{ alpha: true, antialias: false, powerPreference: "low-power" }}
      fallback={null}
      aria-hidden="true"
    >
      {floatingItems.map((item, index) => (
        <SpatialCard
          elements={elements}
          key={item.id}
          anchor={layout[index]}
          activeAnchor={activeIndex < 0 ? undefined : layout[activeIndex]}
          active={active === item.id}
          hasActive={active !== null}
          running={running}
          card={cardProps(item)}
        />
      ))}
    </Canvas>
  );
}
