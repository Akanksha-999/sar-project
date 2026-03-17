import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import StatsCards from "@/components/dashboard/StatsCard";
import RecentJobs from "@/components/dashboard/RecentJobs";
import MapView from "@/components/dashboard/MapView";
import { getProtectedRegions, getDetectionJobs, getAlerts } from "@/lib/supabase-helpers";
import { motion } from "framer-motion";

export default function DashboardOverview() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ regions: 0, alerts: 0, scans: 0, resolved: 0 });

  useEffect(() => {
    async function load() {
      const [regions, jobs, alerts] = await Promise.all([
        getProtectedRegions(),
        user ? getDetectionJobs(user.id) : Promise.resolve([]),
        getAlerts(),
      ]);
      setStats({
        regions: regions.length,
        alerts: alerts.filter((a: any) => a.status === "new").length,
        scans: jobs.length,
        resolved: alerts.filter((a: any) => a.status === "resolved").length,
      });
    }
    load();
  }, [user]);

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h1 className="text-2xl font-bold text-foreground">Dashboard Overview</h1>
        <p className="text-muted-foreground">SARVIGYAN — Automatic SAR Change Detection System</p>
      </motion.div>

      <StatsCards
        totalRegions={stats.regions}
        totalAlerts={stats.alerts}
        activeScans={stats.scans}
        resolvedAlerts={stats.resolved}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-foreground">Recent Detection Jobs</h3>
          <RecentJobs />
        </div>
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-foreground">Protected Regions Map</h3>
          <div className="h-[400px]">
            <MapView />
          </div>
        </div>
      </div>
    </div>
  );
}