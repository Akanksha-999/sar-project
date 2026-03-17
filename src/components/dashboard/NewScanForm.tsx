import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { createDetectionJob } from "@/lib/supabase-helpers";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import MapView from "./MapView";
import { Scan, MapPin } from "lucide-react";
import { motion } from "framer-motion";

export default function NewScanForm() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [t1Date, setT1Date] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().split("T")[0];
  });
  const [t2Date, setT2Date] = useState(() => new Date().toISOString().split("T")[0]);
  const [aoi, setAoi] = useState<object | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !aoi) {
      toast({ title: "Error", description: "Please select an area on the map.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      await createDetectionJob({
        user_id: user.id,
        name,
        area_of_interest: aoi,
        t1_date: t1Date || undefined,
        t2_date: t2Date || undefined,
      });
      toast({ title: "Scan created!", description: "Your detection job has been queued." });
      navigate("/dashboard");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">New Detection Scan</h2>
        <p className="text-muted-foreground">Select an area on the map and configure scan parameters</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-[500px]">
          <MapView
            selectionMode
            onAreaSelected={(geojson) => {
              setAoi(geojson);
              toast({ title: "Area selected", description: "Region of interest captured." });
            }}
          />
        </div>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scan className="h-5 w-5 text-primary" />
              Scan Parameters
            </CardTitle>
            <CardDescription>Configure the detection job</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="scan-name">Scan Name</Label>
                <Input id="scan-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Jim Corbett Q1 2026" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="t1">Baseline Date (T1)</Label>
                <Input id="t1" type="date" value={t1Date} onChange={(e) => setT1Date(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="t2">Current Date (T2)</Label>
                <Input id="t2" type="date" value={t2Date} onChange={(e) => setT2Date(e.target.value)} />
              </div>

              <motion.div
                animate={aoi ? { borderColor: "hsl(162, 72%, 45%)" } : {}}
                className="p-3 rounded-md border border-border"
              >
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className={`h-4 w-4 ${aoi ? "text-primary" : "text-muted-foreground"}`} />
                  <span className={aoi ? "text-primary" : "text-muted-foreground"}>
                    {aoi ? "Area selected ✓" : "Draw rectangle on map to select area"}
                  </span>
                </div>
              </motion.div>

              <Button type="submit" className="w-full" disabled={loading || !aoi}>
                <Scan className="h-4 w-4 mr-2" />
                {loading ? "Creating..." : "Start Detection Scan"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
