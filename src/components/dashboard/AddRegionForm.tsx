import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { createProtectedRegion } from "@/lib/supabase-helpers";
import { supabase } from "@/integrations/supabase/client";
import MapView from "./MapView";
import { Plus, Upload, MapPin, FileJson } from "lucide-react";
import { motion } from "framer-motion";

interface AddRegionFormProps {
  onRegionAdded: () => void;
}

export default function AddRegionForm({ onRegionAdded }: AddRegionFormProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [state, setState] = useState("");
  const [regionType, setRegionType] = useState("national_park");
  const [areaSqKm, setAreaSqKm] = useState("");
  const [geometry, setGeometry] = useState<object | null>(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setName("");
    setState("");
    setRegionType("national_park");
    setAreaSqKm("");
    setGeometry(null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["geojson", "json"].includes(ext ?? "")) {
      toast({ title: "Invalid file", description: "Please upload a .geojson or .json file.", variant: "destructive" });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "File too large", description: "Maximum file size is 5MB.", variant: "destructive" });
      return;
    }

    try {
      const text = await file.text();
      const geojson = JSON.parse(text);

      // Validate GeoJSON structure
      if (geojson.type === "FeatureCollection" && geojson.features?.length > 0) {
        setGeometry(geojson.features[0].geometry);
        const props = geojson.features[0].properties ?? {};
        if (props.name && !name) setName(props.name);
        if (props.state && !state) setState(props.state);
      } else if (geojson.type === "Feature" && geojson.geometry) {
        setGeometry(geojson.geometry);
        const props = geojson.properties ?? {};
        if (props.name && !name) setName(props.name);
        if (props.state && !state) setState(props.state);
      } else if (geojson.type === "Polygon" || geojson.type === "MultiPolygon") {
        setGeometry(geojson);
      } else {
        toast({ title: "Invalid GeoJSON", description: "File must contain a Polygon or MultiPolygon geometry.", variant: "destructive" });
        return;
      }

      // Upload file to storage
      if (user) {
        await supabase.storage
          .from("region-uploads")
          .upload(`${user.id}/${Date.now()}_${file.name}`, file);
      }

      toast({ title: "File loaded", description: "Region boundary extracted from file." });
    } catch (err) {
      toast({ title: "Parse error", description: "Could not parse the uploaded file.", variant: "destructive" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !geometry) {
      toast({ title: "Missing data", description: "Please draw an area on the map or upload a GeoJSON file.", variant: "destructive" });
      return;
    }

    if (!name.trim()) {
      toast({ title: "Name required", description: "Please enter a name for the region.", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      await createProtectedRegion({
        name: name.trim(),
        state: state.trim() || null,
        region_type: regionType,
        area_sq_km: areaSqKm ? parseFloat(areaSqKm) : null,
        geometry,
        user_id: user.id,
      });
      toast({ title: "Region created!", description: `${name} has been added to protected regions.` });
      resetForm();
      setOpen(false);
      onRegionAdded();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Add Protected Region
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-xl">Add Protected Region</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Tabs defaultValue="draw" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="draw" className="gap-2">
                <MapPin className="h-4 w-4" />
                Draw on Map
              </TabsTrigger>
              <TabsTrigger value="upload" className="gap-2">
                <FileJson className="h-4 w-4" />
                Upload GeoJSON
              </TabsTrigger>
            </TabsList>

            <TabsContent value="draw" className="mt-4">
              <div className="h-[350px] rounded-lg overflow-hidden">
                <MapView
                  selectionMode
                  onAreaSelected={(geojson) => {
                    setGeometry(geojson);
                    toast({ title: "Area selected", description: "Region boundary drawn on map." });
                  }}
                />
              </div>
            </TabsContent>

            <TabsContent value="upload" className="mt-4">
              <Card className="border-dashed border-2 border-border bg-secondary/30">
                <CardContent className="p-8 text-center">
                  <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mb-4">
                    Upload a GeoJSON file (.geojson or .json) containing the region boundary
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".geojson,.json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="h-4 w-4 mr-2" />
                    Choose File
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <motion.div
            animate={geometry ? { borderColor: "hsl(162, 72%, 45%)" } : {}}
            className="p-3 rounded-md border border-border"
          >
            <div className="flex items-center gap-2 text-sm">
              <MapPin className={`h-4 w-4 ${geometry ? "text-primary" : "text-muted-foreground"}`} />
              <span className={geometry ? "text-primary font-medium" : "text-muted-foreground"}>
                {geometry ? "Region boundary defined ✓" : "Draw on map or upload a file to define boundary"}
              </span>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="region-name">Region Name *</Label>
              <Input
                id="region-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Jim Corbett National Park"
                required
                maxLength={200}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="region-state">State / Province</Label>
              <Input
                id="region-state"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="e.g., Uttarakhand"
                maxLength={100}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="region-type">Region Type</Label>
              <Select value={regionType} onValueChange={setRegionType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="national_park">National Park</SelectItem>
                  <SelectItem value="wildlife_sanctuary">Wildlife Sanctuary</SelectItem>
                  <SelectItem value="tiger_reserve">Tiger Reserve</SelectItem>
                  <SelectItem value="biosphere_reserve">Biosphere Reserve</SelectItem>
                  <SelectItem value="conservation_reserve">Conservation Reserve</SelectItem>
                  <SelectItem value="community_reserve">Community Reserve</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="region-area">Area (km²)</Label>
              <Input
                id="region-area"
                type="number"
                step="0.01"
                min="0"
                value={areaSqKm}
                onChange={(e) => setAreaSqKm(e.target.value)}
                placeholder="e.g., 1288.31"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => { resetForm(); setOpen(false); }}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !geometry}>
              {loading ? "Creating..." : "Create Region"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
