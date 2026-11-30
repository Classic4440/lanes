import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface LanesProjectRow {
  id: string;
  local_project_id: string | null;
  revision: number;
  user_id: string;
  project_name: string;
  daw_state: Json;
  midi_data: Json | null;
  created_at: string;
  updated_at: string;
}

export interface LanesProjectInsert {
  id?: string;
  local_project_id?: string | null;
  revision?: number;
  user_id: string;
  project_name: string;
  daw_state?: Json;
  midi_data?: Json | null;
  created_at?: string;
  updated_at?: string;
}

export interface LanesProjectUpdate {
  revision?: number;
  project_name?: string;
  daw_state?: Json;
  midi_data?: Json | null;
  updated_at?: string;
}

export interface CreativeSharedAssetRow {
  id: string;
  owner_id: string;
  source_app: "lanes" | "notelab" | "camstudio";
  project_id: string | null;
  storage_path: string;
  file_name: string;
  mime_type: string;
  byte_size: number;
  sha256: string | null;
  metadata: Json;
  created_at: string;
  updated_at: string;
}

export interface CreativeSharedAssetInsert {
  id?: string;
  owner_id: string;
  source_app: "lanes" | "notelab" | "camstudio";
  project_id?: string | null;
  storage_path: string;
  file_name: string;
  mime_type: string;
  byte_size: number;
  sha256?: string | null;
  metadata?: Json;
  created_at?: string;
  updated_at?: string;
}

export interface Database {
  __InternalSupabase: { PostgrestVersion: "14.18" };
  public: {
    Tables: {
      lanes_projects: {
        Row: LanesProjectRow;
        Insert: LanesProjectInsert;
        Update: LanesProjectUpdate;
        Relationships: [];
      };
      creative_shared_assets: {
        Row: CreativeSharedAssetRow;
        Insert: CreativeSharedAssetInsert;
        Update: Partial<Omit<CreativeSharedAssetInsert, "owner_id" | "source_app" | "storage_path">>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}

let browserClient: SupabaseClient | null = null;

function resolveSupabaseConfig(): { url: string; apiKey: string } {
  const metaEnv =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, string | undefined>)
      : undefined;

  // This is the shared CAM creative-app Supabase project. The URL is a public
  // project identifier, not a credential, so keep a safe canonical fallback
  // for Cloudflare Worker builds that only inject the public API key.
  const url =
    metaEnv?.VITE_SUPABASE_URL?.trim() ||
    (typeof process !== 'undefined' ? process.env?.VITE_SUPABASE_URL?.trim() : undefined) ||
    'https://adglpnjjavgohrriieme.supabase.co';

  const apiKey =
    metaEnv?.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    metaEnv?.VITE_SUPABASE_ANON_KEY?.trim() ||
    (typeof process !== 'undefined'
      ? process.env?.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
        process.env?.VITE_SUPABASE_ANON_KEY?.trim()
      : undefined);

  if (!url) {
    throw new Error('Missing VITE_SUPABASE_URL environment variable for Lanes Supabase client.');
  }
  if (!apiKey) {
    throw new Error('Set VITE_SUPABASE_PUBLISHABLE_KEY (recommended) or VITE_SUPABASE_ANON_KEY for the LANES Supabase client.');
  }

  return { url: url.replace(/\/$/, ''), apiKey };
}

export function getSupabaseClient(): SupabaseClient {
  if (!browserClient) {
    const { url, apiKey } = resolveSupabaseConfig();
    browserClient = createClient(url, apiKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return browserClient;
}
