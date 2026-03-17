import { supabase } from "@/integrations/supabase/client";

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sar-proxy`;

async function callSarProxy(endpoint: string, body?: object, method = "POST") {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;

  const res = await fetch(`${FUNCTION_URL}?endpoint=${encodeURIComponent(endpoint)}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(err.error ?? err.message ?? `API error ${res.status}`);
  }

  return res.json();
}

export interface ImageryResult {
  t1_image_url: string;
  t2_image_url: string;
  metadata: { crs?: string; resolution?: string; cloud_cover?: number };
}

export interface ChangeDetectionResult {
  change_map_url: string;
  change_percentage: number;
  confidence: number;
  classifications: Classification[];
}

export interface Classification {
  type: string;
  label: string;
  description: string;
  confidence: number;
  area_sq_m?: number;
  geometry?: object;
}

export async function fetchImagery(aoi: object, t1_date: string, t2_date: string, sensor: "sentinel-1" | "sentinel-2" = "sentinel-2"): Promise<ImageryResult> {
  return callSarProxy("/api/v1/fetch-imagery", { aoi, t1_date, t2_date, sensor });
}

export async function detectChange(aoi: object, t1_date: string, t2_date: string, job_id: string): Promise<ChangeDetectionResult> {
  return callSarProxy("/api/v1/detect-change", { aoi, t1_date, t2_date, job_id });
}

export async function classify(aoi: object, change_map_url: string): Promise<{ classifications: Classification[] }> {
  return callSarProxy("/api/v1/classify", { aoi, change_map_url });
}

export async function checkHealth(): Promise<{ status: string; version: string }> {
  return callSarProxy("/api/v1/health", undefined, "GET");
}
