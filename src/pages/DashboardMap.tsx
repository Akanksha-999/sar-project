import { useState } from "react";
import MapView from "@/components/dashboard/MapView";
import BeforeAfterSlider from "@/components/dashboard/BeforeAfterSlider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Map, Layers, Loader2, Scan, Pencil } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { fetchImagery, detectChange, type ImageryResult, type ChangeDetectionResult, type Classification } from "@/lib/sar-api";
import { format, subMonths } from "date-fns";

const CLASSIFICATION_TYPES = [
  { value: "man_made_structure", label: "Man-made Structure" },
  { value: "deforestation", label: "Deforestation" },
  { value: "mining", label: "Mining Activity" },
  { value: "road_construction", label: "Road Construction" },
  { value: "agriculture_encroachment", label: "Agriculture Encroachment" },
  { value: "water_body_change", label: "Water Body Change" },
  { value: "other", label: "Other" },
];

export default function DashboardMap() {
  const { toast } = useToast();
  const [selectedArea, setSelectedArea] = useState<object | null>(null);
  const [sensor, setSensor] = useState<"sentinel-1" | "sentinel-2">("sentinel-2");
  const [t1Date, setT1Date] = useState(format(subMonths(new Date(), 1), "yyyy-MM-dd"));
  const [t2Date, setT2Date] = useState(format(new Date(), "yyyy-MM-dd"));

  const [imagery, setImagery] = useState<ImageryResult | null>(null);
  const [changeResult, setChangeResult] = useState<ChangeDetectionResult | null>(null);
  const [loadingImagery, setLoadingImagery] = useState(false);
  const [loadingDetection, setLoadingDetection] = useState(false);
  const [editingClassification, setEditingClassification] = useState<number | null>(null);
  const [editedClassifications, setEditedClassifications] = useState<Classification[]>([]);

  const handleFetchImagery = async () => {
    if (!selectedArea) return;
    setLoadingImagery(true);
    setImagery(null);
    try {
      const result = await fetchImagery(selectedArea, t1Date, t2Date, sensor);
      setImagery(result);
      toast({ title: "Imagery loaded", description: `${sensor === "sentinel-1" ? "SAR" : "Optical"} imagery fetched successfully.` });
    } catch (err: any) {
      toast({ title: "Imagery fetch failed", description: err.message, variant: "destructive" });
    } finally {
      setLoadingImagery(false);
    }
  };

  const handleDetectChange = async () => {
    if (!selectedArea) return;
    setLoadingDetection(true);
    setChangeResult(null);
    try {
      const result = await detectChange(selectedArea, t1Date, t2Date, crypto.randomUUID());
      setChangeResult(result);
      setEditedClassifications(result.classifications ?? []);
      toast({ title: "Change detection complete", description: `${result.change_percentage}% change detected.` });
    } catch (err: any) {
      toast({ title: "Detection failed", description: err.message, variant: "destructive" });
    } finally {
      setLoadingDetection(false);
    }
  };

  const updateClassification = (index: number, newType: string) => {
    const updated = [...editedClassifications];
    const match = CLASSIFICATION_TYPES.find((c) => c.value === newType);
    updated[index] = { ...updated[index], type: newType, label: match?.label ?? newType };
    setEditedClassifications(updated);
    setEditingClassification(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Map className="h-6 w-6 text-primary" />
          Map & Analysis
        </h2>
        <p className="text-muted-foreground">Select an area, fetch real satellite imagery, and run change detection</p>
      </div>

      {/* Controls */}
      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Sensor</Label>
              <Select value={sensor} onValueChange={(v: "sentinel-1" | "sentinel-2") => setSensor(v)}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sentinel-1">Sentinel-1 (SAR)</SelectItem>
                  <SelectItem value="sentinel-2">Sentinel-2 (Optical)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Baseline (T1)</Label>
              <Input type="date" value={t1Date} onChange={(e) => setT1Date(e.target.value)} className="w-[160px]" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Current (T2)</Label>
              <Input type="date" value={t2Date} onChange={(e) => setT2Date(e.target.value)} className="w-[160px]" />
            </div>
            <Button onClick={handleFetchImagery} disabled={!selectedArea || loadingImagery} variant="secondary">
              {loadingImagery ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Layers className="h-4 w-4 mr-2" />}
              Fetch Imagery
            </Button>
            <Button onClick={handleDetectChange} disabled={!selectedArea || loadingDetection}>
              {loadingDetection ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Scan className="h-4 w-4 mr-2" />}
              Detect Changes
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="h-[500px]">
        <MapView
          selectionMode
          onAreaSelected={(geojson) => {
            setSelectedArea(geojson);
            setImagery(null);
            setChangeResult(null);
            toast({ title: "Area selected", description: "Now fetch imagery or run change detection." });
          }}
        />
      </div>

      {/* Results */}
      {(imagery || changeResult) && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Before/After imagery */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Layers className="h-5 w-5 text-primary" />
                Before / After Comparison
              </CardTitle>
            </CardHeader>
            <CardContent>
              {imagery ? (
                <BeforeAfterSlider
                  beforeUrl={imagery.t1_image_url}
                  afterUrl={imagery.t2_image_url}
                  beforeLabel={`${sensor === "sentinel-1" ? "SAR" : "Optical"} T1 (${t1Date})`}
                  afterLabel={`${sensor === "sentinel-1" ? "SAR" : "Optical"} T2 (${t2Date})`}
                />
              ) : (
                <div className="aspect-video flex items-center justify-center bg-secondary/30 rounded-lg text-muted-foreground text-sm">
                  Click "Fetch Imagery" to load satellite images for the selected area
                </div>
              )}
            </CardContent>
          </Card>

          {/* Change Detection Results */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg">Analysis Results</CardTitle>
            </CardHeader>
            <CardContent>
              {changeResult ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-md bg-secondary">
                      <span className="text-xs text-muted-foreground">Change Detected</span>
                      <p className="text-xl font-mono font-bold text-warning">{changeResult.change_percentage}%</p>
                    </div>
                    <div className="p-3 rounded-md bg-secondary">
                      <span className="text-xs text-muted-foreground">Confidence</span>
                      <p className="text-xl font-mono font-bold text-primary">{changeResult.confidence}%</p>
                    </div>
                  </div>

                  {editedClassifications.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Classifications</span>
                      {editedClassifications.map((cls, i) => (
                        <div key={i} className="p-3 rounded-md bg-critical/5 border border-critical/20">
                          <div className="flex items-center justify-between mb-1">
                            {editingClassification === i ? (
                              <Select value={cls.type} onValueChange={(v) => updateClassification(i, v)}>
                                <SelectTrigger className="h-7 text-xs w-[200px]">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {CLASSIFICATION_TYPES.map((ct) => (
                                    <SelectItem key={ct.value} value={ct.value}>{ct.label}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <span className="text-xs text-critical uppercase tracking-wider font-medium">
                                {cls.label}
                              </span>
                            )}
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6 text-muted-foreground hover:text-primary"
                              onClick={() => setEditingClassification(editingClassification === i ? null : i)}
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                          </div>
                          <p className="text-sm text-foreground">{cls.description}</p>
                          <p className="text-xs text-muted-foreground mt-1 font-mono">
                            Confidence: {cls.confidence}%
                            {cls.area_sq_m && ` · Area: ${cls.area_sq_m.toLocaleString()} m²`}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="p-3 rounded-md bg-secondary">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider">Selected Area</span>
                    <pre className="text-xs font-mono text-foreground mt-1 overflow-auto max-h-24">
                      {JSON.stringify(selectedArea, null, 2)}
                    </pre>
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground text-sm py-12">
                  Click "Detect Changes" to run ML-based change detection
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}