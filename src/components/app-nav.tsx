import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { AudioWaveform, Info, Layers, ListPlus, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AccountControl } from "@/components/auth/account-control";
import { isEditorPath } from "@/components/editor/paths";
import { editorHasAudio, exportEditorFile, getEditorWindow } from "@/lib/editor/bridge";
import { sendToStudio, type StudioIntake } from "@/lib/editor/handoff";
import { BUILD_INFO } from "@/lib/build-info";

const tab =
  "inline-flex h-full items-center gap-2 border-b-2 border-transparent px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-4";
const tabActive = "border-primary text-foreground";

/** Top bar that switches between the analysis studio and the AudioMass waveform editor. */
export function AppNav() {
  const onEditor = useRouterState({ select: (s) => isEditorPath(s.location.pathname) });
  const navigate = useNavigate();
  const [busy, setBusy] = useState<StudioIntake | null>(null);

  const sendBack = async (mode: StudioIntake) => {
    if (busy) return;
    const win = getEditorWindow();
    if (!editorHasAudio(win)) {
      toast.error("Open or record some audio in the editor first.");
      return;
    }
    setBusy(mode);
    try {
      const file = await exportEditorFile(win, "AudioMass edit");
      if (!file) {
        toast.error("The editor has nothing to send yet.");
        return;
      }
      sendToStudio(file, mode);
      await navigate({ to: "/" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <header className="sticky top-0 z-40 flex h-[var(--shell-h)] items-stretch gap-1 border-b border-border bg-card px-2">
      <nav className="flex items-stretch" aria-label="Workspace">
        <Link to="/" activeOptions={{ exact: true }} className={tab} activeProps={{ className: tabActive }}>
          <Layers />
          Studio
        </Link>
        <Link to="/editor" className={tab} activeProps={{ className: tabActive }}>
          <AudioWaveform />
          Editor
        </Link>
      </nav>
      <div className="ml-auto flex items-center gap-1">
      {onEditor ? (
        <>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7"
            disabled={busy !== null}
            title="Send the editor's audio to the studio as a new, analysed project"
            onClick={() => void sendBack("analyse")}
          >
            <Send />
            Analyse in Studio
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7"
            disabled={busy !== null}
            title="Add the editor's audio to the open studio project as a new track"
            onClick={() => void sendBack("track")}
          >
            <ListPlus />
            Add as track
          </Button>
        </>
      ) : null}
        <BuildInfoPopover />
        <AccountControl />
      </div>
    </header>
  );
}


function BuildInfoPopover() {
  return (
    <details className="relative">
      <summary
        aria-label="Build information"
        title="Build information"
        className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&::-webkit-details-marker]:hidden"
      >
        <Info className="size-4" />
      </summary>
      <section className="absolute right-0 top-full z-50 mt-2 w-[min(21rem,calc(100vw-1rem))] rounded-xl border border-border bg-card/95 p-4 text-card-foreground shadow-xl backdrop-blur-xl">
        <h2 className="text-sm font-semibold">{BUILD_INFO.appName} build information</h2>
        <dl className="mt-3 grid grid-cols-[5.75rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs">
          <dt className="text-muted-foreground">Version</dt>
          <dd className="font-mono">{BUILD_INFO.version}</dd>
          <dt className="text-muted-foreground">Channel</dt>
          <dd className="capitalize">{BUILD_INFO.releaseChannel}</dd>
          <dt className="text-muted-foreground">Commit SHA</dt>
          <dd className="break-all font-mono">{BUILD_INFO.commitSha}</dd>
          <dt className="text-muted-foreground">Build run</dt>
          <dd className="break-all font-mono">{BUILD_INFO.buildNumber}</dd>
          <dt className="text-muted-foreground">Built (UTC)</dt>
          <dd className="break-all font-mono">{BUILD_INFO.buildTimestamp}</dd>
        </dl>
      </section>
    </details>
  );
}
