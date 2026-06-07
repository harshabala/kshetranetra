"use client";

import { useCallback, useEffect, useMemo } from "react";
import EquipmentViewer from "./EquipmentViewer";
import type { EquipmentItem } from "@/lib/types";
import { mapCategoryToType } from "@/lib/equipmentUtils";

/* ------------------------------------------------------------------ */
/*  Props                                                              */
/* ------------------------------------------------------------------ */

interface EquipmentDetailModalProps {
  item: EquipmentItem;
  onClose: () => void;
}

/* ------------------------------------------------------------------ */
/*  Status colors                                                      */
/* ------------------------------------------------------------------ */

const STATUS_COLORS: Record<string, string> = {
  Active: "#00ff41",
  Reserve: "#ffbf00",
  Ordered: "#00e5ff",
};

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function EquipmentDetailModal({
  item,
  onClose,
}: EquipmentDetailModalProps) {
  // Close on Escape
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [handleKeyDown]);

  const specEntries = useMemo(() => {
    if (!item.specs) return [];
    return Object.entries(item.specs).map(([k, v]) => ({
      label: k
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase()),
      value: typeof v === "boolean" ? (v ? "Yes" : "No") : String(v),
    }));
  }, [item.specs]);

  const statusColor = STATUS_COLORS[item.status] || "#888";
  const eqType = mapCategoryToType(item.category);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" />

      {/* Modal content */}
      <div
        className="relative z-10 w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-lg border border-[#00ff41]/20 bg-[#0d0f15] shadow-[0_0_60px_rgba(0,255,65,0.08)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-20 w-8 h-8 flex items-center justify-center rounded border border-white/10 bg-[#111] text-gray-500 hover:text-[#00ff41] hover:border-[#00ff41]/30 transition-colors font-mono text-sm"
        >
          &times;
        </button>

        {/* HUD header line */}
        <div className="border-b border-[#00ff41]/15 px-6 py-3 flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-[#00ff41] animate-pulse" />
          <span className="font-mono text-[10px] tracking-[0.3em] text-[#00ff41]/60 uppercase">
            Equipment Detail // {item.category}
          </span>
        </div>

        <div className="flex flex-col lg:flex-row gap-0">
          {/* Left: 3D Viewer */}
          <div className="lg:w-1/2 p-6 flex items-center justify-center border-b lg:border-b-0 lg:border-r border-white/5">
            <EquipmentViewer
              equipmentType={eqType}
              name={item.item_name}
              modelUrl={undefined}
              width={460}
              height={340}
            />
          </div>

          {/* Right: Specs panel */}
          <div className="lg:w-1/2 p-6">
            {/* Name */}
            <h2 className="font-mono text-lg font-bold text-gray-100 tracking-wider uppercase mb-1">
              {item.item_name}
            </h2>

            {/* Category badge */}
            <span
              className="inline-block rounded px-2 py-0.5 text-[10px] font-mono tracking-wide uppercase mb-4"
              style={{
                background: "rgba(0,229,255,0.12)",
                color: "#00e5ff",
                border: "1px solid rgba(0,229,255,0.2)",
              }}
            >
              {item.category}
            </span>

            {/* Key details grid */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              {item.origin_country && (
                <div>
                  <div className="font-mono text-[9px] uppercase tracking-wider text-gray-600 mb-0.5">
                    Origin Country
                  </div>
                  <div className="font-mono text-sm text-gray-200">
                    {item.origin_country}
                  </div>
                </div>
              )}
              {item.year_inducted && (
                <div>
                  <div className="font-mono text-[9px] uppercase tracking-wider text-gray-600 mb-0.5">
                    Year Inducted
                  </div>
                  <div className="font-mono text-sm text-gray-200">
                    {item.year_inducted}
                  </div>
                </div>
              )}
              <div>
                <div className="font-mono text-[9px] uppercase tracking-wider text-gray-600 mb-0.5">
                  Quantity
                </div>
                <div className="font-mono text-sm font-bold text-[#00ff41]">
                  {item.quantity.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="font-mono text-[9px] uppercase tracking-wider text-gray-600 mb-0.5">
                  Status
                </div>
                <span
                  className="inline-block rounded px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider"
                  style={{
                    color: statusColor,
                    border: `1px solid ${statusColor}33`,
                    background: `${statusColor}11`,
                  }}
                >
                  {item.status}
                </span>
              </div>
            </div>

            {/* Description */}
            {item.description && (
              <div className="mb-5">
                <div className="font-mono text-[9px] uppercase tracking-wider text-gray-600 mb-1">
                  Description
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            )}

            {/* Specifications */}
            {specEntries.length > 0 && (
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#00ff41]/50 mb-2 border-b border-[#00ff41]/10 pb-1">
                  Specifications
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  {specEntries.map(({ label, value }) => (
                    <div key={label}>
                      <div className="font-mono text-[9px] uppercase tracking-wider text-[#00ff41]/40">
                        {label}
                      </div>
                      <div className="font-mono text-[11px] text-[#00ff41] leading-tight">
                        {value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
