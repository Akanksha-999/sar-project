import { supabase } from "@/integrations/supabase/client";

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function getProfile(userId: string) {
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .single();
  return data;
}

export async function getProtectedRegions() {
  const { data } = await supabase
    .from("protected_regions")
    .select("*")
    .order("name");
  return data ?? [];
}

export async function getDetectionJobs(userId: string) {
  const { data } = await supabase
    .from("detection_jobs")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function createDetectionJob(job: {
  user_id: string;
  name: string;
  area_of_interest: object;
  t1_date?: string;
  t2_date?: string;
}) {
  const { data, error } = await supabase
    .from("detection_jobs")
    .insert([job as any])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getAlerts(jobId?: string) {
  let query = supabase
    .from("illegal_activity_alerts")
    .select("*, detection_jobs(name)")
    .order("created_at", { ascending: false });
  if (jobId) query = query.eq("detection_job_id", jobId);
  const { data } = await query;
  return data ?? [];
}

export async function createProtectedRegion(region: {
  name: string;
  state: string | null;
  region_type: string;
  area_sq_km: number | null;
  geometry: object;
  user_id: string;
}) {
  const { data, error } = await supabase
    .from("protected_regions")
    .insert([region as any])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteProtectedRegion(id: string) {
  const { error } = await supabase
    .from("protected_regions")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

export async function updateAlertClassification(alertId: string, updates: {
  title?: string;
  description?: string;
  severity?: string;
  status?: string;
}) {
  const { data, error } = await supabase
    .from("illegal_activity_alerts")
    .update(updates as any)
    .eq("id", alertId)
    .select()
    .single();
  if (error) throw error;
  return data;
}
