import { supabase } from "@/integrations/supabase/client";

const SPRING_BOOT_URL = "http://localhost:8080/api/sar";

async function callSpringBoot(endpoint: string, body?: object, method = "POST") {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;

  console.log(`📡 Calling: ${SPRING_BOOT_URL}${endpoint}`);

  const res = await fetch(`${SPRING_BOOT_URL}${endpoint}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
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
  image_path: string;
  job_id: string;
  metadata: {
    resolution?: string;
    cloud_cover?: number;
    polarization?: string;
    bands?: string;
    processing?: string;
  };
}

export interface ChangeDetectionResult {
  change_map_path: string;
  change_map_url: string;
  before_image_url: string;
  after_image_url: string;
  change_percentage: number;
  confidence: number;
  detected_changes: number;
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

// Simplified function that React will call directly
export async function runChangeDetection(
  aoi: object,
  t1_date: string,
  t2_date: string,
  sensor: "sentinel-1" | "sentinel-2" = "sentinel-2"
): Promise<ChangeDetectionResult> {
  const jobId = crypto.randomUUID();
  const geometry = JSON.stringify(aoi);
  
  console.log("🚀 Starting change detection workflow");
  console.log("📍 AOI:", aoi);
  console.log("📅 Dates:", t1_date, "to", t2_date);
  console.log("🛰️ Sensor:", sensor);
  console.log("🆔 Job ID:", jobId);
  
  // Step 1: Fetch imagery from Earth Engine via Spring Boot
  console.log("📡 Step 1: Fetching Sentinel-1 T1 imagery...");
  const s1_t1 = await callSpringBoot("/fetch-imagery", {
    geometry,
    startDate: t1_date,
    endDate: t1_date,
    sensor: "sentinel-1",
    jobId
  });
  console.log("✅ Sentinel-1 T1 saved to:", s1_t1.image_path);
  
  console.log("📡 Step 2: Fetching Sentinel-1 T2 imagery...");
  const s1_t2 = await callSpringBoot("/fetch-imagery", {
    geometry,
    startDate: t2_date,
    endDate: t2_date,
    sensor: "sentinel-1",
    jobId
  });
  console.log("✅ Sentinel-1 T2 saved to:", s1_t2.image_path);
  
  console.log("📡 Step 3: Fetching Sentinel-2 T1 imagery...");
  const s2_t1 = await callSpringBoot("/fetch-imagery", {
    geometry,
    startDate: t1_date,
    endDate: t1_date,
    sensor: "sentinel-2",
    jobId
  });
  console.log("✅ Sentinel-2 T1 saved to:", s2_t1.image_path);
  
  console.log("📡 Step 4: Fetching Sentinel-2 T2 imagery...");
  const s2_t2 = await callSpringBoot("/fetch-imagery", {
    geometry,
    startDate: t2_date,
    endDate: t2_date,
    sensor: "sentinel-2",
    jobId
  });
  console.log("✅ Sentinel-2 T2 saved to:", s2_t2.image_path);
  
  // Step 5: Run change detection
  console.log("🧠 Step 5: Running change detection AI...");
  const result = await callSpringBoot("/detect-change", {
    sentinel1_t1_path: s1_t1.image_path,
    sentinel1_t2_path: s1_t2.image_path,
    sentinel2_t1_path: s2_t1.image_path,
    sentinel2_t2_path: s2_t2.image_path,
    regionId: jobId,
    geometry: geometry,
    confidenceThreshold: 0.7,
    t1_date: t1_date,
    t2_date: t2_date
  });
  
  console.log("✅ Change detection complete!");
  console.log("📊 Change percentage:", result.change_percentage);
  console.log("🎯 Confidence:", result.confidence);
  console.log("📍 Detected changes:", result.detected_changes);
  
  // Format classifications
  const classifications = (result.classifications || []).map((c: any) => ({
    ...c,
    label: formatChangeType(c.type)
  }));
  
  // Save to Supabase for history
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("detection_jobs").insert({
        id: jobId,
        user_id: user.id,
        name: `Scan ${new Date().toLocaleString()}`,
        area_of_interest: aoi,
        status: "completed",
        t1_date: t1_date,
        t2_date: t2_date,
        results_summary: {
          change_percentage: result.change_percentage,
          confidence: result.confidence,
          detected_changes: result.detected_changes
        }
      });
      console.log("💾 Saved to Supabase history");
    }
  } catch (dbError) {
    console.warn("Could not save to Supabase:", dbError);
  }
  
  return {
    ...result,
    classifications
  };
}

function formatChangeType(type: string): string {
  const types: Record<string, string> = {
    "man_made_structure": "🏗️ Man-made Structure",
    "deforestation": "🌲 Deforestation",
    "mining": "⛏️ Mining Activity",
    "road_construction": "🛣️ Road Construction",
    "agriculture_encroachment": "🌾 Agriculture Encroachment",
    "water_body_change": "💧 Water Body Change",
    "other": "❓ Other Change"
  };
  return types[type] || type;
}

export async function checkHealth(): Promise<{ status: string; service: string; ai_server: string }> {
  return callSpringBoot("/health", undefined, "GET");
}