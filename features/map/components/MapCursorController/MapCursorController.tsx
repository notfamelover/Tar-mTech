"use client";

import { useEffect } from "react";
import { useMap } from "react-leaflet";
import type { MapInteractionMode } from "../../constants";

const CURSOR_BY_MODE: Record<MapInteractionMode, string> = {
  pan: "grab",
  draw: "crosshair",
  start: "pointer",
  end: "pointer",
};

type MapCursorControllerProps = {
  mode: MapInteractionMode;
};

export function MapCursorController({ mode }: MapCursorControllerProps) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();

    const applyCursor = (ctrlHeld: boolean, grabbing: boolean) => {
      if (grabbing) {
        container.style.cursor = "grabbing";
        return;
      }
      if (ctrlHeld) {
        container.style.cursor = "move";
        return;
      }
      container.style.cursor = CURSOR_BY_MODE[mode];
    };

    let ctrlHeld = false;
    let grabbing = false;
    applyCursor(false, false);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Control") return;
      ctrlHeld = true;
      applyCursor(ctrlHeld, grabbing);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key !== "Control") return;
      ctrlHeld = false;
      applyCursor(ctrlHeld, grabbing);
    };
    const onBlur = () => {
      ctrlHeld = false;
      grabbing = false;
      applyCursor(false, false);
    };
    const onMouseDown = (event: MouseEvent) => {
      if (mode === "pan" && !event.ctrlKey) {
        grabbing = true;
        applyCursor(ctrlHeld, grabbing);
      }
    };
    const onMouseUp = () => {
      grabbing = false;
      applyCursor(ctrlHeld, grabbing);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    container.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      container.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      container.style.cursor = "";
    };
  }, [map, mode]);

  return null;
}
