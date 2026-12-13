import { Pause, Play, Square, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { formatClock } from "@/lib/audio/format";
import { formatPosition } from "@/lib/daw/timeline-math";
import type { Project } from "@/lib/daw/types";

const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const KEYS = NOTES.flatMap((n) => [`${n} major`, `${n} minor`]);

export function Transport({
  project,
  playing,
  currentTime,
  duration,
  onPlayPause,
  onStop,
  onSeek,
  onMasterVolume,
  onBpm,
  onKey,
  onDownbeat,
}: {
  project: Project;
  playing: boolean;
  currentTime: number;
  duration: number;
  onPlayPause: () => void;
  onStop: () => void;
  onSeek: (t: number) => void;
  onMasterVolume: (v: number) => void;
  onBpm: (bpm: number) => void;
  onKey: (key: string, mode: "major" | "minor") => void;
  onDownbeat: () => void;
}) {
  const [bpmText, setBpmText] = useState(String(project.bpm));
  useEffect(() => {
    queueMicrotask(() => setBpmText(String(project.bpm)));
  }, [project.bpm]);
  const progress = duration > 0 ? currentTime / duration : 0;
  const commitBpm = () => {
    const v = Number(bpmText);
    if (Number.isFinite(v) && v >= 30 && v <= 300) onBpm(v);
    else setBpmText(String(project.bpm));
  };

  return (
    <>
    <div className="hidden flex-col gap-2 bg-transparent px-4 py-2 md:flex">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button type="button" size="icon" className="size-11" aria-label={playing ? "Pause (Space)" : "Play (Space)"} onClick={onPlayPause}>
            {playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
          </Button>
          <Button type="button" size="icon" variant="secondary" className="size-11" aria-label="Stop" onClick={onStop}>
            <Square className="size-3 fill-current" />
          </Button>
        </div>
        <div className="min-w-[8rem] flex-1">
          <button
            type="button"
            className="flex min-h-11 w-full items-center overflow-hidden rounded-lg bg-muted/60 px-1"
            aria-label="Seek"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              onSeek(((e.clientX - r.left) / r.width) * duration);
            }}
          >
            <span className="block h-1.5 rounded-full bg-primary" style={{ width: `${Math.min(100, progress * 100)}%` }} />
          </button>
        </div>
        <div className="flex items-center gap-4 font-mono text-xs tabular-nums text-muted-foreground">
          <span className="text-foreground">{formatPosition(currentTime, project.bpm, project.beatOffset, project.beatsPerBar)}</span>
          <span>
            {formatClock(currentTime)} / {formatClock(duration)}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        <div className="flex items-center gap-1.5">
          <label htmlFor="bpm-desktop" className="uppercase tracking-wider text-muted-foreground">BPM</label>
          <input
            id="bpm-desktop"
            inputMode="decimal"
            value={bpmText}
            onChange={(e) => setBpmText(e.target.value)}
            onBlur={commitBpm}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            className="h-11 w-16 rounded-md border border-border bg-card px-1.5 text-center font-mono text-foreground outline-none focus:border-primary"
          />
          <Button type="button" size="sm" variant="ghost" className="h-11 min-w-11 px-2 text-xs" title="Half time" onClick={() => onBpm(project.bpm / 2)}>÷2</Button>
          <Button type="button" size="sm" variant="ghost" className="h-11 min-w-11 px-2 text-xs" title="Double time" onClick={() => onBpm(project.bpm * 2)}>×2</Button>
          <Button type="button" size="sm" variant="ghost" className="h-11 px-3 text-xs" title="Make the playhead position the first beat of a bar" onClick={onDownbeat}>Set 1 here</Button>
          {project.bpmConfidence > 0 ? <Confidence value={project.bpmConfidence} corrected={project.corrections.bpm} /> : null}
        </div>
        <div className="flex items-center gap-1.5">
          <label htmlFor="key" className="uppercase tracking-wider text-muted-foreground">Key</label>
          <select
            id="key"
            value={project.key}
            onChange={(e) => onKey(e.target.value, e.target.value.endsWith("minor") ? "minor" : "major")}
            className="h-11 rounded-md border border-border bg-card px-2 font-mono text-foreground"
          >
            {!KEYS.includes(project.key) ? <option value={project.key}>{project.key}</option> : null}
            {KEYS.map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
          {project.keyConfidence > 0 ? <Confidence value={project.keyConfidence} corrected={project.corrections.key} /> : null}
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="uppercase tracking-wider text-muted-foreground">Grid</span>
          <span className="font-mono text-foreground">{project.beatsPerBar}/{project.beatUnit}</span>
        </div>
        <div className="ml-auto flex min-h-11 items-center gap-2">
          <Volume2 className="size-3.5 text-muted-foreground" />
          <Slider className="w-24" min={0} max={1.5} step={0.01} value={[project.masterVolume]} onValueChange={(v) => onMasterVolume(v[0] ?? 1)} aria-label="Master volume" />
        </div>
      </div>
    </div>
    <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] z-[60] flex min-h-[60px] items-center gap-2 rounded-full border border-white/15 bg-card/90 px-3 py-2 shadow-2xl shadow-black/40 backdrop-blur-2xl supports-[backdrop-filter]:bg-card/75 md:hidden">
      <Button type="button" size="icon" className="size-11 shrink-0 rounded-full" aria-label={playing ? "Pause" : "Play"} onClick={onPlayPause}>
        {playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
      </Button>
      <Button type="button" size="icon" variant="secondary" className="size-11 shrink-0 rounded-full" aria-label="Stop" onClick={onStop}>
        <Square className="size-3 fill-current" />
      </Button>
      <label htmlFor="bpm-mobile" className="flex shrink-0 flex-col items-center gap-0.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
        BPM
        <input id="bpm-mobile" inputMode="decimal" value={bpmText} onChange={(e) => setBpmText(e.target.value)} onBlur={commitBpm} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} className="h-11 w-12 rounded-md border border-white/10 bg-background/70 px-1 text-center font-mono text-sm tabular-nums text-foreground outline-none focus:border-primary" aria-label="Tempo in beats per minute" />
      </label>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[10px] tabular-nums text-muted-foreground">
          <span className="text-foreground">{formatPosition(currentTime, project.bpm, project.beatOffset, project.beatsPerBar)}</span>
          <span>{formatClock(currentTime)}</span>
        </div>
        <button type="button" className="flex min-h-11 w-full items-center overflow-hidden rounded-lg bg-muted/60 px-1" aria-label="Seek playback position" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onSeek(((e.clientX - r.left) / r.width) * duration); }}>
          <span className="block h-1.5 rounded-full bg-primary" style={{ width: `${Math.min(100, progress * 100)}%` }} />
        </button>
      </div>
    </div>
    </>
  );
}

function Confidence({ value, corrected }: { value: number; corrected: boolean }) {
  if (corrected) return <span className="rounded-sm bg-secondary px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">edited</span>;
  const label = value >= 0.7 ? "sure" : value >= 0.4 ? "likely" : "unsure";
  return (
    <span
      title={`Detection confidence ${(value * 100).toFixed(0)}%`}
      className={"rounded-sm px-1.5 py-0.5 text-[10px] uppercase tracking-wider " + (value >= 0.7 ? "bg-secondary text-muted-foreground" : "bg-destructive/20 text-destructive")}
    >
      {label}
    </span>
  );
}
