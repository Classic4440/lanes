import { getSupabaseClient } from "../supabase";

export const LANES_MEDIA_BUCKET = "lanes-project-assets";
export const MAX_CLOUD_ASSET_BYTES = 150 * 1024 * 1024;

function assetPath(userId: string, projectId: string, assetId: string): string {
  const safeProjectId = encodeURIComponent(projectId);
  const safeAssetId = encodeURIComponent(assetId);
  return `${userId}/${safeProjectId}/${safeAssetId}`;
}

export async function uploadProjectAsset(
  userId: string,
  projectId: string,
  assetId: string,
  blob: Blob,
  mime: string,
): Promise<void> {
  if (blob.size <= 0) throw new Error("Cannot upload an empty audio asset.");
  if (blob.size > MAX_CLOUD_ASSET_BYTES) {
    throw new Error("This audio file exceeds the 150 MB cloud asset limit. Keep it local or export a smaller file.");
  }
  const path = assetPath(userId, projectId, assetId);
  const { error } = await getSupabaseClient().storage.from(LANES_MEDIA_BUCKET).upload(path, blob, {
    cacheControl: "3600",
    contentType: mime && mime !== "audio/*" ? mime : blob.type || "application/octet-stream",
    upsert: true,
  });
  if (error) throw new Error(`Could not upload "${assetId}" to private cloud storage: ${error.message}`);
}

export async function downloadProjectAsset(
  userId: string,
  projectId: string,
  assetId: string,
): Promise<Blob | null> {
  const path = assetPath(userId, projectId, assetId);
  const { data, error } = await getSupabaseClient().storage.from(LANES_MEDIA_BUCKET).download(path);
  if (error) {
    if (/not found|object not found|404/i.test(error.message)) return null;
    throw new Error(`Could not download "${assetId}" from private cloud storage: ${error.message}`);
  }
  return data;
}

export async function removeProjectAssets(
  userId: string,
  projectId: string,
  assetIds: string[],
): Promise<void> {
  if (assetIds.length === 0) return;
  const paths = assetIds.map((assetId) => assetPath(userId, projectId, assetId));
  const { error } = await getSupabaseClient().storage.from(LANES_MEDIA_BUCKET).remove(paths);
  if (error) throw new Error(`Could not remove LANES cloud media: ${error.message}`);
}
