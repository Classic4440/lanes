import { useEffect, useState } from "react";
import { Download, FolderOpen, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadSharedCreativeAsset, listSharedCreativeAssets } from "@/lib/daw/cloud-media";
import type { CreativeSharedAssetRow } from "@/lib/supabase";

function isImportableAudio(asset: CreativeSharedAssetRow): boolean {
  return asset.mime_type.startsWith("audio/") || /\.(wav|mp3|flac|ogg|m4a|aac|mid|midi)$/i.test(asset.file_name);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function SharedLibraryDialog({
  open,
  onClose,
  onImportFile,
}: {
  open: boolean;
  onClose: () => void;
  onImportFile: (file: File) => void;
}) {
  const [assets, setAssets] = useState<CreativeSharedAssetRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void Promise.resolve().then(async () => {
      if (!active) return;
      setLoading(true);
      setError(null);
      try {
        const rows = await listSharedCreativeAssets();
        if (active) setAssets(rows);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => { active = false; };
  }, [open]);

  if (!open) return null;

  const importAsset = async (asset: CreativeSharedAssetRow) => {
    if (!window.confirm(`Download ${asset.file_name} (${formatBytes(Number(asset.byte_size))}) from your private shared library? This uses your internet data.`)) return;
    setBusyId(asset.id);
    setError(null);
    try {
      const result = await downloadSharedCreativeAsset(asset.id);
      const file = new File([result.blob], result.record.file_name, {
        type: result.record.mime_type || result.blob.type || "application/octet-stream",
      });
      if (isImportableAudio(result.record)) {
        onImportFile(file);
        onClose();
      } else {
        const url = URL.createObjectURL(file);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = file.name;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="shared-library-heading">
      <section className="flex max-h-[82vh] bg-card w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-border p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="shared-library-heading" className="text-base font-semibold">Shared creative library</h2>
            <p className="mt-1 text-xs text-muted-foreground">Private files from LANES, NoteLab2 and CAM Studio, owned by your shared account.</p>
          </div>
          <Button type="button" size="sm" variant="ghost" onClick={onClose}>Close</Button>
        </div>
        {error ? <p className="mt-3 rounded-md bg-destructive/10 p-2 text-xs text-destructive">{error}</p> : null}
        <div className="mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />Loading shared files…</div>
          ) : assets.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No shared files yet. Upload project media or save a MIDI export from NoteLab2.</p>
          ) : assets.map((asset) => (
            <div key={asset.id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{asset.file_name}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{asset.source_app.toUpperCase()} · {asset.mime_type} · {formatBytes(Number(asset.byte_size))}</p>
              </div>
              <Button type="button" size="sm" variant="secondary" disabled={busyId !== null} onClick={() => void importAsset(asset)}>
                {busyId === asset.id ? <LoaderCircle className="size-4 animate-spin" /> : asset.mime_type.startsWith("audio/") ? <FolderOpen className="size-4" /> : <Download className="size-4" />}
                {isImportableAudio(asset) ? "Import" : "Download"}
              </Button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
