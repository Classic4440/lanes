import { getSupabaseClient, type CreativeSharedAssetRow, type Json } from "../supabase";

export const CREATIVE_ASSET_BUCKET = "creative-shared-assets";
export const MAX_CLOUD_ASSET_BYTES = 150 * 1024 * 1024;

function assetPath(userId: string, projectId: string, assetId: string, fileName: string): string {
  const projectFolder = encodeURIComponent(projectId);
  const assetFolder = encodeURIComponent(assetId);
  const name = encodeURIComponent(fileName || assetId);
  return `${userId}/lanes/${projectFolder}/${assetFolder}/${name}`;
}

export async function uploadProjectAsset(
  userId: string,
  projectId: string,
  assetId: string,
  fileName: string,
  blob: Blob,
  mime: string,
  metadata: Record<string, Json> = {},
): Promise<void> {
  if (blob.size <= 0) throw new Error("Cannot upload an empty audio asset.");
  if (blob.size > MAX_CLOUD_ASSET_BYTES) {
    throw new Error("This audio file exceeds the 150 MB cloud asset limit. Keep it local or export a smaller file.");
  }
  const client = getSupabaseClient();
  const path = assetPath(userId, projectId, assetId, fileName);
  const contentType = mime && mime !== "audio/*" ? mime : blob.type || "application/octet-stream";
  const { error: uploadError } = await client.storage.from(CREATIVE_ASSET_BUCKET).upload(path, blob, {
    cacheControl: "3600",
    contentType,
    upsert: true,
  });
  if (uploadError) throw new Error(`Could not upload "${fileName}" to private shared storage: ${uploadError.message}`);

  const { error: metadataError } = await client.from("creative_shared_assets").upsert({
    owner_id: userId,
    source_app: "lanes",
    project_id: projectId,
    storage_path: path,
    file_name: fileName,
    mime_type: contentType,
    byte_size: blob.size,
    metadata: { ...metadata, asset_id: assetId },
    updated_at: new Date().toISOString(),
  }, { onConflict: "owner_id,storage_path" });

  if (metadataError) {
    throw new Error(`Audio uploaded but its shared-library record failed: ${metadataError.message}. Retry the sync; the existing object was left intact.`);
  }
}

export async function downloadProjectAsset(
  userId: string,
  projectId: string,
  assetId: string,
): Promise<Blob | null> {
  const client = getSupabaseClient();
  const { data: record, error: metadataError } = await client
    .from("creative_shared_assets")
    .select("storage_path")
    .eq("owner_id", userId)
    .eq("source_app", "lanes")
    .eq("project_id", projectId)
    .contains("metadata", { asset_id: assetId })
    .maybeSingle();
  if (metadataError) throw new Error(`Could not locate shared audio "${assetId}": ${metadataError.message}`);
  if (!record) return null;
  const { data, error } = await client.storage.from(CREATIVE_ASSET_BUCKET).download(record.storage_path);
  if (error) {
    if (/not found|object not found|404/i.test(error.message)) return null;
    throw new Error(`Could not download "${assetId}" from shared storage: ${error.message}`);
  }
  return data;
}

export async function removeProjectAssets(
  userId: string,
  projectId: string,
  assetIds: string[],
): Promise<void> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from("creative_shared_assets")
    .select("id,storage_path,metadata")
    .eq("owner_id", userId)
    .eq("source_app", "lanes")
    .eq("project_id", projectId);
  if (error) throw new Error(`Could not locate LANES media for deletion: ${error.message}`);
  const wanted = new Set(assetIds);
  const records = (data ?? []).filter((row) => {
    const metadata = row.metadata as Record<string, unknown> | null;
    return wanted.size === 0 || typeof metadata?.asset_id === "string" && wanted.has(metadata.asset_id);
  });
  if (records.length === 0) return;
  const paths = records.map((row) => row.storage_path);
  const { error: storageError } = await client.storage.from(CREATIVE_ASSET_BUCKET).remove(paths);
  if (storageError) throw new Error(`Could not remove LANES shared media: ${storageError.message}`);
  const ids = records.map((row) => row.id);
  const { error: rowError } = await client.from("creative_shared_assets").delete().in("id", ids).eq("owner_id", userId);
  if (rowError) throw new Error(`Media objects were removed but shared-library metadata cleanup failed: ${rowError.message}`);
}

export async function listSharedCreativeAssets(): Promise<CreativeSharedAssetRow[]> {
  const client = getSupabaseClient();
  const { data: auth, error: authError } = await client.auth.getUser();
  if (authError) throw new Error(`Could not verify shared-library account: ${authError.message}`);
  if (!auth.user) throw new Error("Sign in to browse your private creative asset library.");
  const { data, error } = await client.from("creative_shared_assets").select("*")
    .eq("owner_id", auth.user.id).order("updated_at", { ascending: false });
  if (error) throw new Error(`Could not load the shared creative asset library: ${error.message}`);
  return data ?? [];
}

export async function downloadSharedCreativeAsset(assetRecordId: string): Promise<{ record: CreativeSharedAssetRow; blob: Blob }> {
  const client = getSupabaseClient();
  const { data: auth, error: authError } = await client.auth.getUser();
  if (authError) throw new Error(`Could not verify shared-library account: ${authError.message}`);
  if (!auth.user) throw new Error("Sign in to download a shared creative asset.");
  const { data: record, error: rowError } = await client.from("creative_shared_assets").select("*")
    .eq("id", assetRecordId).eq("owner_id", auth.user.id).maybeSingle();
  if (rowError) throw new Error(`Could not locate shared creative asset: ${rowError.message}`);
  if (!record) throw new Error("That shared creative asset does not exist or is not owned by this account.");
  const { data: blob, error } = await client.storage.from(CREATIVE_ASSET_BUCKET).download(record.storage_path);
  if (error || !blob) throw new Error(`Could not download shared creative asset: ${error?.message ?? "File not found"}`);
  return { record, blob };
}
