import { Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Controller } from "@/lib/daw/controller";
import * as ops from "@/lib/daw/ops";
import { PATCHES, type PatchId } from "@/lib/audio/dsp/tone";
import type { Track } from "@/lib/daw/types";

const KIND_LABEL: Record<Track["kind"], string> = { audio: "Audio", analysis: "Detected", chords: "Chords", midi: "MIDI" };

export function TrackHeader({ track, height, controller, compact = false, active = false, onSelect }: {
  track: Track; height: number; controller: Controller; compact?: boolean; active?: boolean; onSelect: () => void;
}) {
  const { store, engine } = controller;
  const meterRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(track.name);

  useEffect(() => { queueMicrotask(() => setName(track.name)); }, [track.name]);
  useEffect(() => {
    if (track.kind !== "audio" && track.kind !== "midi") return;
    let raf = 0;
    let level = 0;
    const tick = () => {
      const target = engine.playing ? engine.trackLevel(track.id) : 0;
      level = Math.max(target, level * 0.88);
      if (meterRef.current) meterRef.current.style.transform = `scaleX(${Math.min(1, level * 1.4)})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [engine, track.id, track.kind]);

  const patch = (p: ops.TrackPatch) => store.commit((proj) => ops.updateTrack(proj, track.id, p));
  const mixable = track.kind === "audio" || track.kind === "midi";

  if (compact) return (
    <div id={`track-header-${track.id}`} className="flex items-center justify-center border-b border-border/80" style={{ height }}>
      <button type="button" title={track.name} aria-label={`Select track ${track.name}`} aria-pressed={active} onClick={onSelect}
        className={`size-11 rounded-xl border text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${active ? "border-primary/60 bg-primary/15 text-primary" : "border-transparent bg-secondary/70 text-muted-foreground hover:text-foreground"}`}>
        {track.name.trim().slice(0, 2).toUpperCase()}
      </button>
    </div>
  );

  return (
    <div id={`track-header-${track.id}`} className={`group relative flex flex-col justify-center border-b border-border/80 px-1.5 ${active ? "bg-primary/[0.07]" : "bg-transparent"}`} style={{ height }}>
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: track.color }} />
      <div className="flex min-h-11 items-center gap-1 pl-1">
        {editing ? (
          <input autoFocus value={name} maxLength={40} onChange={(e) => setName(e.target.value)}
            onBlur={() => { setEditing(false); if (name.trim() && name !== track.name) patch({ name }); else setName(track.name); }}
            onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") { setName(track.name); setEditing(false); } }}
            className="min-h-11 min-w-0 flex-1 rounded-md border border-border bg-background px-1 text-xs text-foreground outline-none focus:border-primary" />
        ) : (
          <button type="button" title="Select track; double-click to rename" aria-pressed={active} onClick={onSelect} onDoubleClick={() => setEditing(true)}
            className="min-h-11 min-w-0 flex-1 truncate rounded-md px-1 text-left text-xs font-medium text-foreground hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            {track.name}
          </button>
        )}
        {mixable ? <>
          <Toggle label="M" title={track.mute ? "Unmute" : "Mute"} on={track.mute} tone="mute" onClick={() => patch({ mute: !track.mute })} />
          <Toggle label="S" title={track.solo ? "Unsolo" : "Solo"} on={track.solo} tone="solo" onClick={() => patch({ solo: !track.solo })} />
        </> : null}
        <button type="button" aria-label={`Delete track ${track.name}`} title="Delete track"
          onClick={() => { if (track.clips.length === 0 || window.confirm(`Delete track "${track.name}" and its ${track.clips.length} clips?`)) store.commit((p) => ops.removeTrack(p, track.id)); }}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <Trash2 className="size-4" />
        </button>
      </div>
      {mixable ? (
        <div className="flex min-h-11 items-center gap-2 pl-1.5">
          <label className="flex min-w-0 flex-1 items-center gap-1 text-[9px] uppercase tracking-wider text-muted-foreground">
            <span>Vol</span>
            <input type="range" min={0} max={1.5} step={0.01} value={track.volume} aria-label={`${track.name} volume`}
              onChange={(e) => patch({ volume: Number(e.target.value) })} onDoubleClick={() => patch({ volume: 1 })}
              className="h-11 min-w-0 flex-1 cursor-pointer touch-pan-y accent-[var(--color-primary)]" />
          </label>
          <label className="flex w-[4.5rem] shrink-0 items-center gap-1 text-[9px] uppercase tracking-wider text-muted-foreground">
            <span>Pan</span>
            <input type="range" min={-1} max={1} step={0.01} value={track.pan} aria-label={`${track.name} pan`} title="Pan (double-click to centre)"
              onChange={(e) => patch({ pan: Number(e.target.value) })} onDoubleClick={() => patch({ pan: 0 })}
              className="h-11 min-w-0 flex-1 cursor-pointer touch-pan-y accent-[var(--color-primary)]" />
          </label>
          <div className="hidden w-10 overflow-hidden rounded-full bg-muted md:block">
            <div ref={meterRef} className="h-1 origin-left rounded-full bg-primary" style={{ transform: "scaleX(0)" }} />
          </div>
        </div>
      ) : null}
      {track.kind === "midi" && track.synth === "keys" ? (
        <div className="flex min-h-11 items-center gap-2 pl-1.5">
          <select aria-label={`${track.name} instrument`} value={track.patch ?? "piano"} onChange={(e) => patch({ patch: e.target.value as PatchId })}
            className="h-11 min-w-0 flex-1 rounded-md border border-border bg-background px-1 text-[11px] text-foreground outline-none focus:border-primary">
            {PATCHES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
          <input type="range" min={0} max={1} step={0.01} value={track.brightness ?? 0.6} aria-label={`${track.name} brightness`}
            title="Brightness (double-click to reset)" onChange={(e) => patch({ brightness: Number(e.target.value) })} onDoubleClick={() => patch({ brightness: 0.6 })}
            className="h-11 w-14 shrink-0 cursor-pointer touch-pan-y accent-[var(--color-primary)]" />
        </div>
      ) : null}
      {track.kind === "midi" && track.synth === "drums" ? (
        <div className="flex min-h-11 items-center pl-1.5 text-[10px] text-muted-foreground" title="Kick, snare and hat sounds were cut from the original track">
          {track.kit && Object.keys(track.kit).length ? "Sounds cut from your track" : "Built-in drum sounds"}
        </div>
      ) : null}
      {height <= 48 ? <span className="sr-only">{KIND_LABEL[track.kind]} track</span> : null}
    </div>
  );
}

function Toggle({ label, title, on, tone, onClick }: { label: string; title: string; on: boolean; tone: "mute" | "solo"; onClick: () => void }) {
  return (
    <button type="button" title={title} aria-label={title} aria-pressed={on} onClick={onClick}
      className={"flex size-11 shrink-0 items-center justify-center rounded-lg text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary " +
        (on ? tone === "solo" ? "bg-primary text-primary-foreground" : "bg-destructive text-white" : "bg-secondary text-muted-foreground hover:text-foreground")}>
      {label}
    </button>
  );
}
