import { useNavigate } from "@tanstack/react-router";
import { AudioWaveform, CloudUpload, Download, FilePlus2, FolderOpen, Library, Redo2, Save, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Controller } from "@/lib/daw/controller";
import { sendToEditor } from "@/lib/editor/handoff";
import { formatSaved, useControllerState, useProjectState } from "./use-studio";

export function ProjectBar({ controller, onOpen, onOpenShared }: { controller: Controller; onOpen: () => void; onOpenShared: () => void }) {
  const ps = useProjectState(controller);
  const cs = useControllerState(controller);
  const project = ps.project!;
  const [name, setName] = useState(project.name);
  const [exportOpen, setExportOpen] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    queueMicrotask(() => setName(project.name));
  }, [project.name]);

  useEffect(() => {
    const refreshCloudAccount = () => void controller.refreshProjects();
    window.addEventListener("lanes-auth-changed", refreshCloudAccount);
    return () => window.removeEventListener("lanes-auth-changed", refreshCloudAccount);
  }, [controller]);

  const commitName = () => {
    if (name.trim() && name.trim() !== project.name) controller.renameProject(name);
    else setName(project.name);
  };
  const editMix = async () => {
    const file = await controller.renderMixFile();
    if (!file) return;
    sendToEditor(file);
    await navigate({ to: "/editor" });
  };
  const run = (fn: () => void | Promise<void>) => () => {
    setExportOpen(false);
    void fn();
  };

  return (
    <div className="relative z-20 flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 bg-card/80 px-3 py-2 backdrop-blur-xl">
      <p className="font-display text-sm font-semibold tracking-tight">LANES</p>
      <input
        value={name}
        maxLength={80}
        aria-label="Project name"
        onChange={(e) => setName(e.target.value)}
        onBlur={commitName}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        className="h-11 w-44 min-w-0 rounded-md border border-transparent bg-transparent px-2 text-sm text-foreground outline-none hover:border-border focus:border-primary"
      />
      <span className={"text-xs " + (cs.saveError ? "text-destructive" : "text-muted-foreground")} role="status">
        {cs.saveError ? "Could not save locally" : formatSaved(ps.lastSavedAt, ps.dirty)}
      </span>
      <span className={"text-[11px] " + (cs.cloudStatus === "error" || cs.cloudMediaStatus === "error" ? "text-destructive" : "text-muted-foreground")} role="status" title={cs.cloudSyncError ?? "Project structure and audio media are uploaded separately."}>
        {cs.cloudStatus === "synced" ? "Cloud synced" : cs.cloudStatus === "syncing" ? "Cloud syncing…" : cs.cloudStatus === "error" ? "Cloud sync issue" : "Local only"}
        {cs.cloudMediaStatus === "uploading" || cs.cloudMediaStatus === "downloading" ? ` · Media ${cs.cloudMediaProgress?.completed ?? 0}/${cs.cloudMediaProgress?.total ?? 0}` : cs.cloudMediaStatus === "complete" ? " · Media ready" : ""}
      </span>

      <div className="ml-auto flex flex-wrap items-center gap-1">
        <Button type="button" size="sm" className="min-h-11 min-w-11 px-3" variant="ghost" aria-label="Undo (Ctrl+Z)" title="Undo (Ctrl+Z)" disabled={!ps.canUndo} onClick={() => controller.store.undo()}>
          <Undo2 className="size-4" />
        </Button>
        <Button type="button" size="sm" className="min-h-11 min-w-11 px-3" variant="ghost" aria-label="Redo (Ctrl+Shift+Z)" title="Redo (Ctrl+Shift+Z)" disabled={!ps.canRedo} onClick={() => controller.store.redo()}>
          <Redo2 className="size-4" />
        </Button>
        <span className="mx-1 h-5 w-px bg-border" />
        <Button type="button" size="sm" className="min-h-11 min-w-11 px-3" variant="ghost" title="New project" onClick={() => void controller.closeProject()}>
          <FilePlus2 className="size-4" />
          New
        </Button>
        <Button type="button" size="sm" className="min-h-11 min-w-11 px-3" variant="ghost" title="Open a saved project" onClick={onOpen}>
          <FolderOpen className="size-4" />
          Open
        </Button>
        <Button type="button" size="sm" className="min-h-11 min-w-11 px-3" variant="ghost" title="Sync project structure and MIDI to your private cloud account" onClick={() => void controller.syncCurrentProject()} disabled={Boolean(cs.busy)}>
          <CloudUpload className="size-4" />
          Sync cloud
        </Button>
        {Object.keys(project.assets).length > 0 ? (
          <Button type="button" size="sm" className="min-h-11 min-w-11 px-3" variant="ghost" title="Upload this project's original audio files to private cloud storage" onClick={() => void controller.syncProjectMedia()} disabled={Boolean(cs.busy) || cs.cloudStatus === "signed-out"}>
            <CloudUpload className="size-4" />
            Upload media
          </Button>
        ) : null}
        {cs.missing.length > 0 ? (
          <Button type="button" size="sm" className="min-h-11 min-w-11 px-3" variant="ghost" title="Download missing original audio files from private cloud storage" onClick={() => void controller.downloadMissingProjectMedia()} disabled={Boolean(cs.busy) || cs.cloudStatus === "signed-out"}>
            <Download className="size-4" />
            Download media ({cs.missing.length})
          </Button>
        ) : null}
        <Button type="button" size="sm" className="min-h-11 min-w-11 px-3" variant="ghost" title="Browse private files shared by connected creative apps" onClick={onOpenShared} disabled={cs.cloudStatus === "signed-out"}>
          <Library className="size-4" />
          Shared library
        </Button>
        <Button type="button" size="sm" className="min-h-11 min-w-11 px-3" variant="ghost" title="Save now (Ctrl+S)" onClick={() => void controller.saveNow()}>
          <Save className="size-4" />
          Save
        </Button>
        <Button
          type="button"
          size="sm"
          className="min-h-11 min-w-11 px-3"
          variant="ghost"
          title="Save a copy under a new name"
          onClick={() => {
            const n = window.prompt("Save a copy as:", `${project.name} copy`);
            if (n && n.trim()) void controller.saveAs(n);
          }}
        >
          Save as…
        </Button>
        <Button type="button" size="sm" className="min-h-11 min-w-11 px-3" variant="ghost" title="Bounce the mix and open it in the waveform editor" onClick={() => void editMix()}>
          <AudioWaveform className="size-4" />
          Edit mix
        </Button>
        <div className="relative">
          <Button type="button" size="sm" className="min-h-11 min-w-11 px-3" variant="secondary" aria-expanded={exportOpen} onClick={() => setExportOpen((o) => !o)}>
            <Download className="size-4" />
            Export
          </Button>
          {exportOpen ? (
            <div role="menu" className="absolute right-0 z-40 mt-1 w-60 overflow-hidden rounded-md border border-border bg-card shadow-lg">
              <Item onClick={run(() => controller.exportMixWav())} title="Mix to WAV" hint="Bounces everything you hear" />
              <Item onClick={run(() => controller.exportTrackWavs())} title="Each audio track to WAV" hint="Stems and imports, one file each" />
              <Item onClick={run(() => controller.exportSelectionWav())} disabled={ps.selection.length === 0} title="Selected clips to WAV" hint={ps.selection.length ? `${ps.selection.length} selected` : "Select clips first"} />
              <Item onClick={run(() => controller.exportMidiFile())} title="MIDI file" hint="Drums, bass, chords and MIDI tracks" />
              <Item onClick={run(() => controller.exportProjectFile())} title="Project file (.lanes.json)" hint="Edits and analysis, without audio" />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Item({ title, hint, onClick, disabled }: { title: string; hint: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" role="menuitem" disabled={disabled} onClick={onClick} className="block min-h-11 w-full px-3 py-2 text-left hover:bg-secondary disabled:opacity-40">
      <span className="block text-sm text-foreground">{title}</span>
      <span className="block text-xs text-muted-foreground">{hint}</span>
    </button>
  );
}
