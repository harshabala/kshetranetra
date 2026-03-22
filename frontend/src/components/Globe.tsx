"use client";

import { useEffect, useRef } from "react";

export default function Globe({ onReady }: { onReady?: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    import("globe.gl").then((GlobeModule) => {
      const Globe = GlobeModule.default;

      if (!containerRef.current) return;

      const globe = Globe()(containerRef.current)
        .globeImageUrl("")
        .backgroundColor("rgba(0,0,0,0)")
        .showAtmosphere(true)
        .atmosphereColor("#0088ff")
        .atmosphereAltitude(0.15)
        .hexPolygonsData([])
        .hexPolygonResolution(3)
        .hexPolygonMargin(0.4)
        .hexPolygonColor(() => "rgba(0, 136, 255, 0.08)")
        .width(containerRef.current.clientWidth)
        .height(containerRef.current.clientHeight);

      fetch("https://unpkg.com/world-atlas@2/countries-110m.json")
        .then((res) => res.json())
        .then((worldData) => {
          import("topojson-client").then(({ feature }) => {
            const countries = feature(worldData, worldData.objects.countries);
            globe
              .polygonsData(countries.features)
              .polygonCapColor(() => "rgba(0, 136, 255, 0.06)")
              .polygonSideColor(() => "rgba(0, 136, 255, 0.02)")
              .polygonStrokeColor(() => "rgba(0, 136, 255, 0.2)")
              .polygonAltitude(0.005);
          });
        });

      globe.controls().autoRotate = true;
      globe.controls().autoRotateSpeed = 0.3;
      globe.controls().enableZoom = false;

      onReady?.();

      return () => {
        globe._destructor?.();
      };
    });
  }, [onReady]);

  return <div ref={containerRef} className="w-full h-full" />;
}
