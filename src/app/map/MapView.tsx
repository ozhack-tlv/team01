"use client";

import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";

export type Pin = { id: number; name: string; lat: number; lng: number; price: number; rating: number; reviews: number; emoji: string; label: string };

// Tilted (3D) map: every provider is a pin with price and star rating.
export function MapView({ pins, center }: { pins: Pin[]; center: [number, number] }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!el.current) return;
    maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
    const map = new maplibregl.Map({
      container: el.current,
      center: [center[1], center[0]],
      zoom: 11.2,
      pitch: 58,
      bearing: -18,
      style: {
        version: 8,
        sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, attribution: "© OpenStreetMap" } },
        layers: [{ id: "osm", type: "raster", source: "osm" }],
      },
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-left");
    for (const p of pins) {
      const d = document.createElement("a");
      d.href = `/provider/${p.id}`;
      d.className = "nm-pin";
      d.style.cssText = "display:flex;align-items:center;gap:6px;padding:5px 10px 5px 7px;border-radius:999px;background:#fff;color:#1e1b4b;font:600 13px sans-serif;white-space:nowrap;box-shadow:0 8px 20px rgba(79,70,229,.35),0 0 0 2px #7c3aed;text-decoration:none";
      d.innerHTML = `<span class="nm-pin-emoji">${p.emoji}</span><span><b>${p.price ? `₪${p.price}` : "חינם"}</b>${p.reviews ? ` · ★ ${p.rating.toFixed(1)}` : " · חדש"}</span>`;
      d.title = `${p.name} · ${p.label}`;
      new maplibregl.Marker({ element: d, anchor: "bottom" }).setLngLat([p.lng, p.lat]).addTo(map);
    }
    return () => map.remove();
  }, [pins, center]);

  return <div ref={el} className="h-[70vh] min-h-[420px] w-full overflow-hidden rounded-3xl shadow-2xl shadow-violet-500/20" />;
}
