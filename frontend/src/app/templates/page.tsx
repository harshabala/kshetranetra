"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getTemplates, useTemplate, deleteTemplate, createTemplate } from "@/lib/api";
import type { ScenarioTemplate } from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  Save-as-Template Modal                                             */
/* ------------------------------------------------------------------ */

function SaveTemplateModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [promptText, setPromptText] = useState("");
  const [timeResolution, setTimeResolution] = useState("day");
  const [tagsInput, setTagsInput] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim() || !promptText.trim()) return;
    setSaving(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);
      await createTemplate({
        name: name.trim(),
        description: description.trim() || undefined,
        prompt_text: promptText.trim(),
        time_resolution: timeResolution,
        tags,
      });
      onSaved();
      onClose();
    } catch {
      // silently fail for now
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      style={{ background: "rgba(4, 6, 13, 0.85)", backdropFilter: "blur(6px)" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-lg p-6"
        style={{
          border: "1px solid rgba(72, 175, 255, 0.22)",
          borderRadius: 16,
          background: "linear-gradient(180deg, rgba(14,20,38,0.96), rgba(8,12,24,0.98))",
          boxShadow: "0 0 40px rgba(72,175,255,0.08), 0 24px 80px rgba(0,0,0,0.6)",
        }}
      >
        <h2 className="font-mono text-sm tracking-[0.24em] text-kn-info">SAVE AS TEMPLATE</h2>

        <div className="mt-5 space-y-4">
          <div>
            <label className="font-mono text-[10px] tracking-[0.2em] text-gray-500">NAME</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-gray-100 outline-none focus:border-kn-info/40"
              placeholder="e.g. Arctic Resource War"
            />
          </div>

          <div>
            <label className="font-mono text-[10px] tracking-[0.2em] text-gray-500">DESCRIPTION</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-gray-100 outline-none focus:border-kn-info/40"
              placeholder="Optional description"
            />
          </div>

          <div>
            <label className="font-mono text-[10px] tracking-[0.2em] text-gray-500">PROMPT TEXT</label>
            <textarea
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              rows={4}
              className="mt-1 w-full resize-none rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm leading-6 text-gray-100 outline-none focus:border-kn-info/40"
              placeholder="Describe the scenario to simulate..."
            />
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label className="font-mono text-[10px] tracking-[0.2em] text-gray-500">TIME RESOLUTION</label>
              <select
                value={timeResolution}
                onChange={(e) => setTimeResolution(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-gray-100 outline-none focus:border-kn-info/40"
              >
                <option value="day">Day</option>
                <option value="hour">Hour</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="font-mono text-[10px] tracking-[0.2em] text-gray-500">TAGS (COMMA-SEPARATED)</label>
              <input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-gray-100 outline-none focus:border-kn-info/40"
                placeholder="e.g. asia, naval, high-stakes"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-full border border-white/10 px-5 py-2 font-mono text-[11px] tracking-[0.2em] text-gray-400 transition hover:border-white/20 hover:text-white"
          >
            CANCEL
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !name.trim() || !promptText.trim()}
            className="rounded-full border border-kn-friendly/40 bg-kn-friendly/10 px-5 py-2 font-mono text-[11px] tracking-[0.2em] text-kn-friendly transition hover:bg-kn-friendly/20 disabled:border-gray-800 disabled:bg-transparent disabled:text-gray-700"
          >
            {saving ? "SAVING..." : "SAVE TEMPLATE"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Tag Chip                                                           */
/* ------------------------------------------------------------------ */

function TagChip({
  tag,
  active,
  onClick,
}: {
  tag: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-[0.18em] uppercase transition ${
        active
          ? "border-kn-info/50 bg-kn-info/15 text-kn-info"
          : "border-white/10 bg-white/[0.03] text-gray-500 hover:border-kn-info/30 hover:text-kn-info"
      }`}
    >
      {tag}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Template Card                                                      */
/* ------------------------------------------------------------------ */

function TemplateCard({
  template,
  onLaunch,
  onDelete,
  launching,
}: {
  template: ScenarioTemplate;
  onLaunch: () => void;
  onDelete: () => void;
  launching: boolean;
}) {
  return (
    <div className="hud-panel rounded-[20px] p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold text-white leading-6">{template.name}</h3>
          {template.is_builtin && (
            <span className="shrink-0 rounded border border-kn-warning/30 bg-kn-warning/10 px-1.5 py-0.5 font-mono text-[9px] tracking-[0.2em] text-kn-warning">
              BUILTIN
            </span>
          )}
        </div>

        {template.description && (
          <p className="mt-2 text-xs leading-5 text-gray-400 line-clamp-2">{template.description}</p>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {template.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[9px] tracking-[0.15em] uppercase text-gray-500"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
        <span className="font-mono text-[10px] tracking-[0.2em] text-gray-600">
          {template.use_count} LAUNCH{template.use_count !== 1 ? "ES" : ""}
        </span>

        <div className="flex gap-2">
          {!template.is_builtin && (
            <button
              onClick={onDelete}
              className="rounded-full border border-kn-hostile/30 px-3 py-1.5 font-mono text-[10px] tracking-[0.18em] text-kn-hostile/70 transition hover:bg-kn-hostile/10 hover:text-kn-hostile"
            >
              DELETE
            </button>
          )}
          <button
            onClick={onLaunch}
            disabled={launching}
            className="rounded-full border border-kn-friendly/40 bg-kn-friendly/10 px-4 py-1.5 font-mono text-[10px] tracking-[0.18em] text-kn-friendly transition hover:bg-kn-friendly/20 disabled:border-gray-800 disabled:bg-transparent disabled:text-gray-700"
          >
            {launching ? "LAUNCHING..." : "LAUNCH"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<ScenarioTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const fetchTemplates = useCallback(async () => {
    try {
      const data = await getTemplates();
      setTemplates(data);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  // Collect all unique tags
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    templates.forEach((t) => t.tags.forEach((tag) => tagSet.add(tag)));
    return Array.from(tagSet).sort();
  }, [templates]);

  // Filter templates
  const filtered = useMemo(() => {
    return templates.filter((t) => {
      if (activeTag && !t.tags.includes(activeTag)) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          t.name.toLowerCase().includes(q) ||
          (t.description || "").toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.includes(q))
        );
      }
      return true;
    });
  }, [templates, activeTag, searchQuery]);

  const handleLaunch = async (id: string) => {
    setLaunchingId(id);
    try {
      const scenario = await useTemplate(id);
      router.push(`/scenario/${scenario.id}`);
    } catch {
      setLaunchingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTemplate(id);
      setTemplates((prev) => prev.filter((t) => t.id !== id));
    } catch {
      // silently fail
    }
  };

  return (
    <main className="hud-shell scanlines min-h-screen px-6 py-8 md:px-10">
      {/* Header */}
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <div>
            <Link
              href="/"
              className="font-mono text-[10px] tracking-[0.24em] text-kn-info hover:text-white transition"
            >
              &larr; COMMAND CENTER
            </Link>
            <h1 className="mt-3 text-2xl font-semibold tracking-[0.1em] text-white">
              SCENARIO TEMPLATES
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              Reusable scenario configurations. Launch a template to instantly create a new simulation.
            </p>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="rounded-full border border-kn-info/40 bg-kn-info/10 px-5 py-2.5 font-mono text-[11px] tracking-[0.2em] text-kn-info transition hover:bg-kn-info/20"
          >
            + NEW TEMPLATE
          </button>
        </div>

        {/* Search + Tag Filters */}
        <div className="mt-6 space-y-4">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-kn-info/50">
              {">"}
            </span>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search templates..."
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-2.5 pl-8 pr-4 font-mono text-sm text-gray-100 placeholder:text-gray-600 outline-none focus:border-kn-info/30"
            />
          </div>

          {allTags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <TagChip
                tag="ALL"
                active={activeTag === null}
                onClick={() => setActiveTag(null)}
              />
              {allTags.map((tag) => (
                <TagChip
                  key={tag}
                  tag={tag}
                  active={activeTag === tag}
                  onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Template Grid */}
        {loading ? (
          <div className="mt-16 text-center">
            <p className="font-mono text-xs tracking-[0.3em] text-kn-info animate-pulse">
              LOADING TEMPLATES...
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-16 text-center">
            <p className="font-mono text-xs tracking-[0.3em] text-gray-600">
              NO TEMPLATES FOUND
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                onLaunch={() => handleLaunch(template.id)}
                onDelete={() => handleDelete(template.id)}
                launching={launchingId === template.id}
              />
            ))}
          </div>
        )}
      </div>

      {/* Save Template Modal */}
      {showModal && (
        <SaveTemplateModal
          onClose={() => setShowModal(false)}
          onSaved={fetchTemplates}
        />
      )}
    </main>
  );
}
