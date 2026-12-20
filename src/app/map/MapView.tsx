"use client";

import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";

export type Pin = { id: number; name: string; lat: number; lng: number; price: number; rating: number; reviews: number; emoji: string; label: string; href?: string; tag?: string };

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
      d.href = p.href ?? `/provider/${p.id}`;
      d.className = "nm-pin";
      d.style.cssText = "display:flex;align-items:center;gap:6px;padding:3px 9px 3px 5px;border-radius:999px;background:#fff;color:#1e1b4b;font:600 12px sans-serif;white-space:nowrap;box-shadow:0 8px 20px rgba(79,70,229,.35),0 0 0 2px #7c3aed;text-decoration:none";
      const isJob = Boolean(p.tag);
      if (isJob) d.style.boxShadow = "0 8px 20px rgba(245,158,11,.45),0 0 0 2px #f59e0b";
      const stars = p.reviews ? `★ ${p.rating.toFixed(1)}` : "חדש";
      // Built with textContent (never innerHTML): names come from users.
      const mk = (css: string, text: string) => {
        const s = document.createElement("span");
        s.style.cssText = css;
        s.textContent = text;
        return s;
      };
      const col = mk("display:flex;flex-direction:column;line-height:1.25", "");
      const line = mk("", "");
      if (isJob) line.append(mk("font-weight:800;color:#b45309", p.tag!));
      else line.append(mk("font-weight:800;color:#7c3aed", p.price ? `₪${p.price}` : "חינם"), mk("", " · "), mk("color:#d97706", stars));
      // The name shows only on hover / keyboard focus, to keep the map readable.
      const nm = mk("font-weight:700;display:none", p.name);
      col.append(nm, line);
      const show = () => {
        nm.style.display = "block";
        d.style.zIndex = "10";
      };
      const hide = () => {
        nm.style.display = "none";
        d.style.zIndex = "";
      };
      d.addEventListener("mouseenter", show);
      d.addEventListener("mouseleave", hide);
      d.addEventListener("focus", show);
      d.addEventListener("blur", hide);
      d.append(mk("font-size:16px", p.emoji), col);
      d.title = `${p.name} · ${p.label}`;
      new maplibregl.Marker({ element: d, anchor: "bottom" }).setLngLat([p.lng, p.lat]).addTo(map);
    }
    if (pins.length > 1) {
      const b = new maplibregl.LngLatBounds([pins[0].lng, pins[0].lat], [pins[0].lng, pins[0].lat]);
      pins.forEach((p) => b.extend([p.lng, p.lat]));
      map.fitBounds(b, { padding: 70, maxZoom: 13, pitch: 58, bearing: -18, duration: 0 });
    }
    const me = document.createElement("div");
    me.title = "האזור שלכם";
    me.style.cssText = "width:18px;height:18px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 8px rgba(37,99,235,.25)";
    new maplibregl.Marker({ element: me }).setLngLat([center[1], center[0]]).addTo(map);
    return () => map.remove();
  }, [pins, center]);

  return <div ref={el} className="h-[65vh] min-h-[380px] w-full overflow-hidden rounded-3xl shadow-2xl shadow-violet-500/20" />;
}
