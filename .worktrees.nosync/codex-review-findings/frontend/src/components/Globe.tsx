"use client";

import { useEffect, useImperativeHandle, useRef, forwardRef } from "react";

const hotspots = [
  { lat: 34.4, lng: 78.2, size: 0.45 },
  { lat: 21.5, lng: 118.1, size: 0.34 },
  { lat: 54.8, lng: 24.7, size: 0.26 },
];

const arcs = [
  { startLat: 28.6, startLng: 77.2, endLat: 35.3, endLng: 77.8 },
  { startLat: 39.9, startLng: 116.4, endLat: 24.9, endLng: 67.0 },
  { startLat: 37.6, startLng: -122.3, endLat: 14.6, endLng: 120.9 },
];

export interface GlobeHandle {
  zoomTo: (lat: number, lng: number, altitude?: number, durationMs?: number) => void;
}

const Globe = forwardRef<GlobeHandle, { onReady?: () => void }>(function Globe({ onReady }, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const globeInstanceRef = useRef<any>(null);

  useImperativeHandle(ref, () => ({
    zoomTo(lat: number, lng: number, altitude = 0.5, durationMs = 2000) {
      const globe = globeInstanceRef.current;
      if (!globe) return;
      globe.controls().autoRotate = false;
      globe.pointOfView({ lat, lng, altitude }, durationMs);
    },
  }));

  useEffect(() => {
    let disposed = false;
    let cleanup: (() => void) | null = null;

    import("globe.gl").then((GlobeModule) => {
      const Globe = GlobeModule.default;

      if (!containerRef.current || disposed) {
        return;
      }

      // globe.gl runtime API is a factory: Globe()(element)
      // but its type declarations define it as a constructor.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const globe = (Globe as any)()(containerRef.current)
        .globeImageUrl("")
        .backgroundColor("rgba(0,0,0,0)")
        .showAtmosphere(true)
        .atmosphereColor("#48afff")
        .atmosphereAltitude(0.18)
        .hexPolygonsData([])
        .hexPolygonResolution(3)
        .hexPolygonMargin(0.36)
        .hexPolygonColor(() => "rgba(72, 175, 255, 0.09)")
        .pointsData(hotspots)
        .pointColor(() => "#ffe16b")
        .pointAltitude("size")
        .pointRadius(0.22)
        .pointResolution(12)
        .arcsData(arcs)
        .arcColor(() => ["rgba(72, 175, 255, 0.95)", "rgba(255, 225, 107, 0.25)"])
        .arcDashLength(0.35)
        .arcDashGap(1.2)
        .arcDashInitialGap(() => Math.random())
        .arcDashAnimateTime(2800)
        .arcStroke(0.55)
        .width(containerRef.current.clientWidth)
        .height(containerRef.current.clientHeight);

      globeInstanceRef.current = globe;

      fetch("https://unpkg.com/world-atlas@2/countries-110m.json")
        .then((res) => res.json())
        .then((worldData) => {
          if (disposed) {
            return;
          }

          import("topojson-client").then(({ feature }) => {
            if (disposed) {
              return;
            }

            const countries = feature(worldData, worldData.objects.countries) as unknown as GeoJSON.FeatureCollection;
            globe
              .polygonsData(countries.features)
              .polygonCapColor(() => "rgba(72, 175, 255, 0.08)")
              .polygonSideColor(() => "rgba(72, 175, 255, 0.02)")
              .polygonStrokeColor(() => "rgba(130, 182, 255, 0.22)")
              .polygonAltitude(0.007);
          });
        });

      globe.controls().autoRotate = true;
      globe.controls().autoRotateSpeed = 0.22;
      globe.controls().enableZoom = false;
      globe.pointOfView({ lat: 23, lng: 86, altitude: 2.1 }, 0);

      const handleResize = () => {
        if (!containerRef.current) {
          return;
        }

        globe.width(containerRef.current.clientWidth).height(containerRef.current.clientHeight);
      };

      window.addEventListener("resize", handleResize);
      onReady?.();
      cleanup = () => {
        window.removeEventListener("resize", handleResize);
        globe._destructor?.();
      };
    });

    return () => {
      disposed = true;
      globeInstanceRef.current = null;
      cleanup?.();
    };
  }, [onReady]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_35%,rgba(4,6,13,0.4)_65%,rgba(4,6,13,0.88)_100%)]" />
    </div>
  );
});

export default Globe;
