import { useState, useEffect } from "react";
import { getProtectedRegions, deleteProtectedRegion } from "@/lib/supabase-helpers";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Shield, Trees, MapPin, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import AddRegionForm from "./AddRegionForm";

export default function RegionsList() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [regions, setRegions] = useState<any[]>([]);

  const loadRegions = () => {
    getProtectedRegions().then(setRegions);
  };

  useEffect(() => {
    loadRegions();
  }, []);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete region "${name}"? This cannot be undone.`)) return;
    try {
      await deleteProtectedRegion(id);
      toast({ title: "Region deleted", description: `${name} has been removed.` });
      loadRegions();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const typeIcon = (type: string) => {
    return type === "wildlife_sanctuary" ? Trees : Shield;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Protected Regions</h2>
          <p className="text-muted-foreground">Indian national parks and wildlife sanctuaries under monitoring</p>
        </div>
        <AddRegionForm onRegionAdded={loadRegions} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {regions.map((region, i) => {
          const Icon = typeIcon(region.region_type);
          const isOwner = user && region.user_id === user.id;
          return (
            <motion.div
              key={region.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="bg-card border-border hover:border-primary/30 transition-colors">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <Icon className="h-6 w-6 text-primary" />
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs capitalize">
                        {region.region_type?.replace("_", " ")}
                      </Badge>
                      {isOwner && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDelete(region.id, region.name)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <h3 className="font-semibold text-foreground mb-1">{region.name}</h3>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                    <MapPin className="h-3 w-3" />
                    {region.state || "—"}
                  </div>
                  <div className="text-sm font-mono text-muted-foreground">
                    {region.area_sq_km ? `${region.area_sq_km} km²` : "—"}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
