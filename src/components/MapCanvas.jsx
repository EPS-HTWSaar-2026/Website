import { Stage, Layer, Line, Circle, Text, Group, Rect } from "react-konva";
import { useEffect, useMemo, useRef, useState } from "react";

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function toNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function firstNumber(...values) {
  for (const value of values) {
    const n = toNumber(value);
    if (n !== null) return n;
  }
  return null;
}

function getTagId(tag) {
  return tag?.tag_mac || tag?.tag_id || tag?.id || "unknown-tag";
}

function isInsideMap(point, mapMeta) {
  return (
    point &&
    point.x >= 0 &&
    point.x <= mapMeta.width &&
    point.y >= 0 &&
    point.y <= mapMeta.height
  );
}

function getTagWorldPosition(tag, mapMeta) {
  const rawX = firstNumber(
    tag?.x,
    tag?.pos_x,
    tag?.position_x,
    tag?.estimated_x,
    tag?.location?.x,
    tag?.coordinates?.x
  );
  const rawY = firstNumber(
    tag?.y,
    tag?.pos_y,
    tag?.position_y,
    tag?.estimated_y,
    tag?.location?.y,
    tag?.coordinates?.y
  );

  if (rawX === null || rawY === null) return null;

  const unitConversion = toNumber(tag?.unit_conversion) ?? 0.01;
  const offsetX = toNumber(tag?.offset_x) ?? 48;
  const offsetY = toNumber(tag?.offset_y) ?? 2488;

  const candidates = [
    // Backend already sends meters in the map coordinate system.
    { x: rawX, y: rawY, mode: "meters" },

    // Backend sends centimeters or scaled raw values without offset.
    { x: rawX * unitConversion, y: rawY * unitConversion, mode: "scaled" },

    // Backend sends raw coordinates requiring zero-offset calibration.
    {
      x: (rawX - offsetX) * unitConversion,
      y: (rawY - offsetY) * unitConversion,
      mode: "offset",
    },

    // Alternative Y-axis convention used by some coordinate systems.
    {
      x: (rawX - offsetX) * unitConversion,
      y: (offsetY - rawY) * unitConversion,
      mode: "offset-inverted-y",
    },
  ];

  const valid = candidates.find((candidate) => isInsideMap(candidate, mapMeta));
  const chosen = valid ?? candidates[1];

  return {
    rawX,
    rawY,
    x: chosen.x,
    y: chosen.y,
    mode: chosen.mode,
    isOut: !isInsideMap(chosen, mapMeta),
  };
}

export default function MapCanvas({
  state,
  tags = [],
  onMouseWorldChange,
  onAddWall,
  onUpdateWall,
  onSetPendingWallStart,
  onAddAnchor,
  onUpdateAnchor,
  onMoveAnchor,
  onSelectEntity,
  onPanChange,
}) {
  const { mapMeta, walls, anchors, ui } = state;
  const stageRef = useRef(null);
  const containerRef = useRef(null);
  const [size, setSize] = useState({ width: 1000, height: 620 });

  const mapWidth = mapMeta.width;
  const mapHeight = mapMeta.height;
  const snapStep = mapMeta.gridSize || 0.5;
  const widthPx = mapWidth * mapMeta.scale;
  const heightPx = mapHeight * mapMeta.scale;
  const currentScale = ui.pan?.scale || 1;

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const updateSize = () => {
      const rect = element.getBoundingClientRect();
      setSize({
        width: Math.max(320, Math.floor(rect.width)),
        height: Math.max(420, Math.floor(rect.height)),
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(element);
    window.addEventListener("resize", updateSize);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateSize);
    };
  }, []);

  const visibleTags = useMemo(
    () =>
      tags
        .map((tag) => ({ tag, tagId: getTagId(tag), position: getTagWorldPosition(tag, mapMeta) }))
        .filter((item) => item.position !== null),
    [tags, mapMeta]
  );

  const toPxX = (m) => m * mapMeta.scale;
  const toPxY = (m) => m * mapMeta.scale;

  const screenToWorld = () => {
    const stage = stageRef.current;
    if (!stage) return { x: 0, y: 0 };

    const transform = stage.getAbsoluteTransform().copy().invert();
    const pointer = stage.getPointerPosition();
    if (!pointer) return { x: 0, y: 0 };

    const relPos = transform.point(pointer);
    const worldX = Math.round((relPos.x / mapMeta.scale) / snapStep) * snapStep;
    const worldY = Math.round((relPos.y / mapMeta.scale) / snapStep) * snapStep;

    return {
      x: clamp(worldX, 0, mapWidth),
      y: clamp(worldY, 0, mapHeight),
    };
  };

  const handleAnchorMove = (id, position) => {
    const callback = onUpdateAnchor || onMoveAnchor;
    callback?.(id, position);
  };

  return (
    <div ref={containerRef} className="map-canvas-shell">
      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        x={ui.pan?.x ?? 0}
        y={ui.pan?.y ?? 0}
        scaleX={currentScale}
        scaleY={currentScale}
        draggable={ui.activeTool === "pan"}
        onWheel={(e) => {
          e.evt.preventDefault();
          const stage = stageRef.current;
          if (!stage) return;

          const oldScale = stage.scaleX();
          const pointer = stage.getPointerPosition();
          if (!pointer) return;

          const mousePointTo = {
            x: (pointer.x - stage.x()) / oldScale,
            y: (pointer.y - stage.y()) / oldScale,
          };

          const speed = 1.12;
          const newScale = clamp(e.evt.deltaY < 0 ? oldScale * speed : oldScale / speed, 0.35, 5);
          const newPos = {
            x: pointer.x - mousePointTo.x * newScale,
            y: pointer.y - mousePointTo.y * newScale,
            scale: newScale,
          };

          stage.scale({ x: newScale, y: newScale });
          stage.position({ x: newPos.x, y: newPos.y });
          onPanChange?.(newPos);
        }}
        onDragEnd={(e) => {
          onPanChange?.({ x: e.target.x(), y: e.target.y(), scale: currentScale });
        }}
        onMouseMove={() => onMouseWorldChange?.(screenToWorld())}
        onMouseDown={(e) => {
          if (ui.activeTool === "pan") return;

          const isBackground = e.target === e.target.getStage() || e.target.name() === "background";
          if (!isBackground) return;

          const world = screenToWorld();

          if (ui.activeTool === "wall") {
            if (!ui.pendingWallStart) {
              onSetPendingWallStart?.(world);
            } else {
              onAddWall?.({
                x1: ui.pendingWallStart.x,
                y1: ui.pendingWallStart.y,
                x2: world.x,
                y2: world.y,
              });
              onSetPendingWallStart?.(null);
            }
          } else if (ui.activeTool === "anchor") {
            onAddAnchor?.(world);
          } else if (ui.activeTool === "select") {
            onSelectEntity?.(null);
          }
        }}
      >
        <Layer>
          <Rect
            x={0}
            y={0}
            width={widthPx}
            height={heightPx}
            fill="#ffffff"
            name="background"
            shadowBlur={10}
            shadowOpacity={0.12}
          />

          {ui.showGrid !== false &&
            (() => {
              const lines = [];
              for (let x = 0; x <= mapWidth; x += snapStep) {
                const isMajor = Math.abs(x % 1) < 0.0001;
                lines.push(
                  <Line
                    key={`v-${x}`}
                    points={[toPxX(x), 0, toPxX(x), heightPx]}
                    stroke={isMajor ? "#cbd5e1" : "#eef2f7"}
                    strokeWidth={1 / currentScale}
                    listening={false}
                  />
                );
              }
              for (let y = 0; y <= mapHeight; y += snapStep) {
                const isMajor = Math.abs(y % 1) < 0.0001;
                lines.push(
                  <Line
                    key={`h-${y}`}
                    points={[0, toPxY(y), widthPx, toPxY(y)]}
                    stroke={isMajor ? "#cbd5e1" : "#eef2f7"}
                    strokeWidth={1 / currentScale}
                    listening={false}
                  />
                );
              }
              return lines;
            })()}

          {walls.allIds.map((id) => {
            const wall = walls.byId[id];
            const isSelected = ui.selectedEntity?.id === id;
            return (
              <Line
                key={id}
                points={[toPxX(wall.x1), toPxY(wall.y1), toPxX(wall.x2), toPxY(wall.y2)]}
                stroke={isSelected ? "#ef4444" : "#1e293b"}
                strokeWidth={(wall.thickness ? Math.max(wall.thickness * mapMeta.scale, 4) : 8) / currentScale}
                lineCap="round"
                onClick={(e) => {
                  e.cancelBubble = true;
                  onSelectEntity?.({ type: "wall", id });
                }}
              />
            );
          })}

          {anchors.allIds.map((id) => {
            const anchor = anchors.byId[id];
            const isSelected = ui.selectedEntity?.id === id;
            return (
              <Group
                key={id}
                x={toPxX(anchor.x)}
                y={toPxY(anchor.y)}
                draggable={ui.activeTool === "select"}
                onDragEnd={(e) => {
                  const node = e.target;
                  const newX = clamp(Math.round((node.x() / mapMeta.scale) / snapStep) * snapStep, 0, mapWidth);
                  const newY = clamp(Math.round((node.y() / mapMeta.scale) / snapStep) * snapStep, 0, mapHeight);
                  handleAnchorMove(id, { x: newX, y: newY });
                }}
                onClick={(e) => {
                  e.cancelBubble = true;
                  onSelectEntity?.({ type: "anchor", id });
                }}
              >
                <Rect
                  width={18 / currentScale}
                  height={18 / currentScale}
                  offsetX={9 / currentScale}
                  offsetY={9 / currentScale}
                  fill={isSelected ? "#ef4444" : anchor.color || "#3b82f6"}
                  rotation={45}
                  stroke="#ffffff"
                  strokeWidth={2 / currentScale}
                />
                <Text
                  text={anchor.name || id}
                  y={16 / currentScale}
                  width={110 / currentScale}
                  offsetX={55 / currentScale}
                  align="center"
                  fontSize={12 / currentScale}
                  fill="#1e293b"
                  fontStyle="bold"
                />
              </Group>
            );
          })}

          {visibleTags.map(({ tag, tagId, position }) => {
            const isOut = position.isOut;
            const safeX = clamp(position.x, 0, mapWidth);
            const safeY = clamp(position.y, 0, mapHeight);
            const isSelected = ui.selectedEntity?.id === tagId;
            const label = `${position.x.toFixed(2)}m, ${position.y.toFixed(2)}m`;

            return (
              <Group
                key={tagId}
                x={toPxX(safeX)}
                y={toPxY(safeY)}
                onClick={(e) => {
                  e.cancelBubble = true;
                  onSelectEntity?.({ type: "tag", id: tagId });
                }}
              >
                {isSelected && (
                  <Circle
                    radius={24 / currentScale}
                    fill="rgba(244, 63, 94, 0.12)"
                    stroke="#f43f5e"
                    strokeWidth={1.5 / currentScale}
                  />
                )}
                <Circle
                  radius={isSelected ? 9 / currentScale : 7 / currentScale}
                  fill={isOut ? "#f59e0b" : "#f43f5e"}
                  stroke="#ffffff"
                  strokeWidth={2 / currentScale}
                />
                <Text
                  text={label}
                  x={10 / currentScale}
                  y={-18 / currentScale}
                  fontSize={10 / currentScale}
                  fill={isOut ? "#b45309" : "#64748b"}
                  fontStyle={isSelected ? "bold" : "normal"}
                />
              </Group>
            );
          })}

          {ui.pendingWallStart && ui.activeTool === "wall" && (
            <Line
              points={[
                toPxX(ui.pendingWallStart.x),
                toPxY(ui.pendingWallStart.y),
                toPxX(ui.mouseWorld.x),
                toPxY(ui.mouseWorld.y),
              ]}
              stroke="#10b981"
              strokeWidth={2 / currentScale}
              dash={[5, 5]}
            />
          )}
        </Layer>
      </Stage>
    </div>
  );
}
