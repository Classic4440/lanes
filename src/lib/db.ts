import {
  getSupabaseClient,
  type Json,
  type LanesProjectInsert,
  type LanesProjectRow,
  type LanesProjectUpdate,
} from './supabase';

export type { Json, LanesProjectRow, LanesProjectInsert, LanesProjectUpdate };

export interface MidiNoteEvent {
  note: number | string;
  velocity?: number;
  startTime?: number;
  duration?: number;
  channel?: number;
  [key: string]: Json | undefined;
}

export interface MidiPayload {
  source?: string;
  bpm?: number;
  timeSignature?: [number, number] | string;
  notes?: MidiNoteEvent[];
  tracks?: Array<{
    id?: string;
    name?: string;
    notes?: MidiNoteEvent[];
    [key: string]: Json | undefined;
  }>;
  [key: string]: Json | undefined;
}

export interface DawProjectRecord {
  id: string;
  userId: string;
  projectName: string;
  dawState: Json;
  midiData: Json | null;
  createdAt: string;
  updatedAt: string;
  revision: number;
}

export interface SaveLanesProjectInput {
  id?: string;
  expectedRevision?: number | null;
  createdAt?: string;
  projectName: string;
  dawState?: Json;
  midiData?: Json | null;
}

export interface AttachMidiInput {
  projectId: string;
  midiData: MidiPayload | Json;
  mergeNotes?: boolean;
}

function mapRowToRecord(row: LanesProjectRow): DawProjectRecord {
  return {
    id: row.local_project_id ?? row.id,
    userId: row.user_id,
    projectName: row.project_name,
    dawState: row.daw_state ?? {},
    midiData: row.midi_data ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    revision: Number(row.revision ?? 1),
  };
}

export async function requireAuthenticatedUserId(): Promise<string> {
  const client = getSupabaseClient();
  const { data, error } = await client.auth.getUser();
  if (error) {
    throw new Error(`Failed to verify Supabase auth session: ${error.message}`);
  }
  if (!data.user?.id) {
    throw new Error('Authentication required: sign in with Supabase Auth to access Lanes projects.');
  }
  return data.user.id;
}

export async function getOptionalAuthenticatedUserId(): Promise<string | null> {
  const client = getSupabaseClient();
  const { data, error } = await client.auth.getUser();
  if (error) {
    if (/session|auth session|not authenticated/i.test(error.message)) return null;
    throw new Error(`Failed to verify Supabase auth session: ${error.message}`);
  }
  return data.user?.id ?? null;
}

export async function listUserLanesProjects(): Promise<DawProjectRecord[]> {
  const client = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await client.from('lanes_projects').select('*')
    .eq('user_id', userId).not('local_project_id', 'is', null).order('updated_at', { ascending: false });
  if (error) throw new Error(`Failed to load Lanes cloud projects: ${error.message}`);
  return (data ?? []).map((row) => mapRowToRecord(row as LanesProjectRow));
}

export async function getLanesProjectById(projectId: string): Promise<DawProjectRecord | null> {
  const localId = projectId.trim();
  if (!localId) throw new Error('Project ID is required.');
  const client = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await client.from('lanes_projects').select('*')
    .eq('user_id', userId).eq('local_project_id', localId).maybeSingle();
  if (error) throw new Error(`Failed to fetch Lanes cloud project "${localId}": ${error.message}`);
  return data ? mapRowToRecord(data as LanesProjectRow) : null;
}

export async function createLanesProject(input: SaveLanesProjectInput): Promise<DawProjectRecord> {
  const name = input.projectName.trim();
  if (!name) throw new Error('Project name cannot be empty.');
  const localId = input.id?.trim() || globalThis.crypto.randomUUID();
  const client = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await client.from('lanes_projects').insert({
    user_id: userId, local_project_id: localId, project_name: name,
    daw_state: input.dawState ?? {}, midi_data: input.midiData ?? null,
    created_at: input.createdAt ?? new Date().toISOString(),
    updated_at: new Date().toISOString(), revision: 1,
  }).select('*').single();
  if (error || !data) throw new Error(`Failed to create Lanes cloud project: ${error?.message ?? 'Unknown database error'}`);
  return mapRowToRecord(data as LanesProjectRow);
}

/** Save one metadata-only project snapshot using optimistic concurrency. */
export async function saveLanesProject(input: SaveLanesProjectInput): Promise<DawProjectRecord> {
  const name = input.projectName.trim();
  const localId = input.id?.trim();
  if (!localId) throw new Error('A stable local project id is required for cloud sync.');
  if (!name) throw new Error('Project name cannot be empty.');
  const client = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data: current, error: readError } = await client.from('lanes_projects')
    .select('id,revision').eq('user_id', userId).eq('local_project_id', localId).maybeSingle();
  if (readError) throw new Error(`Failed to check cloud project revision: ${readError.message}`);
  if (!current) {
    if (input.expectedRevision !== undefined && input.expectedRevision !== null) {
      throw new Error('Cloud project was removed or ownership changed. Refresh cloud projects before saving again.');
    }
    return createLanesProject(input);
  }
  const currentRevision = Number(current.revision ?? 1);
  if (input.expectedRevision !== undefined && input.expectedRevision !== currentRevision) {
    throw new Error('Cloud conflict: this project changed on another device. Load the cloud copy or export your local project before overwriting it.');
  }
  const { data, error } = await client.from('lanes_projects').update({
    project_name: name, daw_state: input.dawState ?? {}, midi_data: input.midiData ?? null,
    updated_at: new Date().toISOString(), revision: currentRevision + 1,
  }).eq('id', current.id).eq('user_id', userId).eq('revision', currentRevision).select('*').maybeSingle();
  if (error) throw new Error(`Failed to save Lanes cloud project: ${error.message}`);
  if (!data) throw new Error('Cloud conflict: another device saved this project first. Refresh before trying again.');
  return mapRowToRecord(data as LanesProjectRow);
}

export async function deleteLanesProjectById(projectId: string): Promise<void> {
  const client = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { error } = await client.from('lanes_projects').delete()
    .eq('user_id', userId).eq('local_project_id', projectId);
  if (error) throw new Error(`Failed to delete Lanes cloud project: ${error.message}`);
}

export async function updateDawState(projectId: string, dawState: Json): Promise<DawProjectRecord> {
  const current = await getLanesProjectById(projectId);
  if (!current) throw new Error(`Lanes cloud project "${projectId}" was not found or is not owned by the current user.`);
  return saveLanesProject({ id: projectId, expectedRevision: current.revision,
    projectName: current.projectName, dawState, midiData: current.midiData, createdAt: current.createdAt });
}

function mergeMidiPayloads(existing: Json | null, incoming: MidiPayload | Json): Json {
  if (
    existing &&
    typeof existing === 'object' &&
    !Array.isArray(existing) &&
    incoming &&
    typeof incoming === 'object' &&
    !Array.isArray(incoming)
  ) {
    const prevObj = existing as Record<string, Json | undefined>;
    const nextObj = incoming as Record<string, Json | undefined>;
    const prevNotes = Array.isArray(prevObj.notes) ? prevObj.notes : [];
    const nextNotes = Array.isArray(nextObj.notes) ? nextObj.notes : [];

    return {
      ...prevObj,
      ...nextObj,
      notes: [...prevNotes, ...nextNotes],
    };
  }

  return incoming;
}

export async function receiveNoteLabMidi(input: AttachMidiInput): Promise<DawProjectRecord> {
  const client = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const now = new Date().toISOString();

  let nextMidiPayload: Json = input.midiData as Json;

  if (input.mergeNotes) {
    const current = await getLanesProjectById(input.projectId);
    if (!current) {
      throw new Error(`Lanes project "${input.projectId}" was not found or is not owned by the current user.`);
    }
    nextMidiPayload = mergeMidiPayloads(current.midiData, input.midiData as Json);
  }

  const { data, error } = await client
    .from('lanes_projects')
    .update({
      midi_data: nextMidiPayload,
      updated_at: now,
    })
    .eq('local_project_id', input.projectId)
    .eq('user_id', userId)
    .select('*')
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to attach NoteLab MIDI data to project "${input.projectId}": ${error.message}`);
  }
  if (!data) {
    throw new Error(`Lanes project "${input.projectId}" was not found or is not owned by the current user.`);
  }

  return mapRowToRecord(data);
}

export async function clearProjectMidiData(projectId: string): Promise<DawProjectRecord> {
  return receiveNoteLabMidi({
    projectId,
    midiData: null,
    mergeNotes: false,
  });
}

export async function ensureDbReady(): Promise<void> {
  await getSupabaseClient().auth.getSession();
}

export const db = {
  ensureReady: ensureDbReady,
  listProjects: listUserLanesProjects,
  getProject: getLanesProjectById,
  createProject: createLanesProject,
  saveProject: saveLanesProject,
  updateDawState,
  receiveNoteLabMidi,
  clearMidiData: clearProjectMidiData,
};
