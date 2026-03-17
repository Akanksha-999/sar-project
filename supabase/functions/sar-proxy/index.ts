import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * SAR Proxy Edge Function
 * 
 * This function proxies requests between the frontend and your external
 * Python FastAPI server for SAR image processing and change detection.
 * 
 * === EXTERNAL API CONTRACT ===
 * 
 * Your FastAPI server must implement these endpoints:
 * 
 * 1. POST /api/v1/fetch-imagery
 *    Request: { aoi: GeoJSON, t1_date: string, t2_date: string, sensor: "sentinel-1"|"sentinel-2" }
 *    Response: { t1_image_url: string, t2_image_url: string, metadata: { crs, resolution, cloud_cover? } }
 * 
 * 2. POST /api/v1/detect-change  
 *    Request: { aoi: GeoJSON, t1_date: string, t2_date: string, job_id: string }
 *    Response: { 
 *      change_map_url: string,
 *      change_percentage: number,
 *      confidence: number,
 *      classifications: [{ type: string, area_sq_m: number, confidence: number, geometry: GeoJSON }]
 *    }
 * 
 * 3. POST /api/v1/classify
 *    Request: { aoi: GeoJSON, change_map_url: string }
 *    Response: { 
 *      classifications: [{ 
 *        type: "man_made_structure"|"deforestation"|"mining"|"road_construction"|"agriculture_encroachment"|"water_body_change"|"other",
 *        label: string, description: string, confidence: number, geometry: GeoJSON 
 *      }]
 *    }
 * 
 * 4. GET /api/v1/health
 *    Response: { status: "ok", version: string }
 */

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const SAR_API_URL = Deno.env.get("SAR_API_URL");
    if (!SAR_API_URL) {
      return new Response(
        JSON.stringify({
          error: "SAR_API_URL is not configured",
          message:
            "The external SAR processing API URL has not been set. Please configure the SAR_API_URL secret.",
          api_contract: {
            description: "Your Python FastAPI server should implement these endpoints:",
            base_url: "Set SAR_API_URL to your FastAPI server base URL (e.g., https://your-server.com)",
            endpoints: {
              "POST /api/v1/fetch-imagery": {
                request: { aoi: "GeoJSON Polygon", t1_date: "YYYY-MM-DD", t2_date: "YYYY-MM-DD", sensor: "sentinel-1|sentinel-2" },
                response: { t1_image_url: "string", t2_image_url: "string", metadata: {} },
              },
              "POST /api/v1/detect-change": {
                request: { aoi: "GeoJSON Polygon", t1_date: "YYYY-MM-DD", t2_date: "YYYY-MM-DD", job_id: "uuid" },
                response: { change_map_url: "string", change_percentage: "number", confidence: "number", classifications: [] },
              },
              "POST /api/v1/classify": {
                request: { aoi: "GeoJSON Polygon", change_map_url: "string" },
                response: { classifications: [] },
              },
              "GET /api/v1/health": {
                response: { status: "ok", version: "string" },
              },
            },
          },
        }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Authenticate the user
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
    const authHeader = req.headers.get("Authorization");
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader ?? "" } },
    });
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const url = new URL(req.url);
    const endpoint = url.searchParams.get("endpoint");

    if (!endpoint) {
      return new Response(JSON.stringify({ error: "Missing 'endpoint' query parameter" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const allowedEndpoints = [
      "/api/v1/fetch-imagery",
      "/api/v1/detect-change",
      "/api/v1/classify",
      "/api/v1/health",
    ];

    if (!allowedEndpoints.includes(endpoint)) {
      return new Response(JSON.stringify({ error: `Endpoint '${endpoint}' is not allowed` }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Proxy the request
    const targetUrl = `${SAR_API_URL}${endpoint}`;
    const proxyHeaders: Record<string, string> = { "Content-Type": "application/json" };

    let body: string | undefined;
    if (req.method !== "GET") {
      body = await req.text();
    }

    const proxyResponse = await fetch(targetUrl, {
      method: req.method,
      headers: proxyHeaders,
      body,
    });

    const responseData = await proxyResponse.text();

    return new Response(responseData, {
      status: proxyResponse.status,
      headers: {
        ...corsHeaders,
        "Content-Type": proxyResponse.headers.get("Content-Type") ?? "application/json",
      },
    });
  } catch (error: unknown) {
    console.error("SAR proxy error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
