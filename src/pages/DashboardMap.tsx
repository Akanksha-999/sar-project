import { useState } from "react";
import MapView from "@/components/dashboard/MapView";
import BeforeAfterSlider from "@/components/dashboard/BeforeAfterSlider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Map, Layers, Loader2, Scan, Pencil, Wifi } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { runChangeDetection, checkHealth, type ChangeDetectionResult, type Classification } from "@/lib/sar-api";
import { format, subMonths } from "date-fns";

const CLASSIFICATION_TYPES = [
  { value: "man_made_structure", label: "🏗️ Man-made Structure" },
  { value: "deforestation", label: "🌲 Deforestation" },
  { value: "mining", label: "⛏️ Mining Activity" },
  { value: "road_construction", label: "🛣️ Road Construction" },
  { value: "agriculture_encroachment", label: "🌾 Agriculture Encroachment" },
  { value: "water_body_change", label: "💧 Water Body Change" },
  { value: "other", label: "❓ Other" },
];

export default function DashboardMap() {
  const { toast } = useToast();
  const [selectedArea, setSelectedArea] = useState<object | null>(null);
  const [sensor, setSensor] = useState<"sentinel-1" | "sentinel-2">("sentinel-2");
  //const [t1Date, setT1Date] = useState(format(subMonths(new Date(), 1), "yyyy-MM-dd"));
  //const [t2Date, setT2Date] = useState(format(new Date(), "yyyy-MM-dd"));
const [t1Date, setT1Date] = useState("2024-01-15");
const [t2Date, setT2Date] = useState("2024-02-15");

  const [changeResult, setChangeResult] = useState<ChangeDetectionResult | null>(null);
  const [loadingDetection, setLoadingDetection] = useState(false);
  const [editingClassification, setEditingClassification] = useState<number | null>(null);
  const [editedClassifications, setEditedClassifications] = useState<Classification[]>([]);
  const [testingBackend, setTestingBackend] = useState(false);

  // Debug: Test backend connection
  const handleTestBackend = async () => {
    setTestingBackend(true);
    console.log("🔌 Testing backend connection...");
    try {
      const health = await checkHealth();
      console.log("✅ Health check result:", health);
      toast({ 
        title: "✅ Backend Connected!", 
        description: `Spring Boot: ${health.service || "OK"}, AI Server: ${health.ai_server || "Connected"}`,
      });
    } catch (err: any) {
      console.error("❌ Backend connection failed:", err);
      toast({ 
        title: "❌ Backend Not Reachable", 
        description: "Make sure Spring Boot is running on port 8080. Error: " + err.message,
        variant: "destructive" 
      });
    } finally {
      setTestingBackend(false);
    }
  };

  // Main change detection function
  const handleDetectChange = async () => {
    if (!selectedArea) {
      toast({ 
        title: "No Area Selected", 
        description: "Please draw a rectangle on the map first.", 
        variant: "destructive" 
      });
      return;
    }
    
    setLoadingDetection(true);
    setChangeResult(null);
    
    console.log("🔍 Starting change detection...");
    console.log("📍 Selected Area:", selectedArea);
    console.log("📅 T1 Date:", t1Date);
    console.log("📅 T2 Date:", t2Date);
    console.log("🛰️ Sensor:", sensor);
    
    try {
      // Show initial toast
      toast({ 
        title: "🔄 Processing", 
        description: "Fetching satellite imagery from Earth Engine and running AI analysis...", 
      });
      
      // Call the main detection function
      const result = await runChangeDetection(
        selectedArea,
        t1Date,
        t2Date,
        sensor
      );
      
      console.log("✅ Detection complete!", result);
      
      // Update state with results
      setChangeResult(result);
      setEditedClassifications(result.classifications ?? []);
      
      // Show success toast with details
      toast({ 
        title: "✅ Change Detection Complete!", 
        description: `${result.change_percentage}% change detected with ${result.confidence}% confidence. Found ${result.detected_changes} areas of concern.`,
      });
      
    } catch (err: any) {
      console.error("❌ Detection failed:", err);
      toast({ 
        title: "Detection Failed", 
        description: err.message || "Unknown error occurred. Check console for details.", 
        variant: "destructive" 
      });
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
        <p className="text-muted-foreground">Select an area, then run change detection to analyze satellite imagery</p>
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
                  <SelectItem value="sentinel-1">🛰️ Sentinel-1 (SAR)</SelectItem>
                  <SelectItem value="sentinel-2">📷 Sentinel-2 (Optical)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Baseline Date (T1)</Label>
              <Input type="date" value={t1Date} onChange={(e) => setT1Date(e.target.value)} className="w-[160px]" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Current Date (T2)</Label>
              <Input type="date" value={t2Date} onChange={(e) => setT2Date(e.target.value)} className="w-[160px]" />
            </div>
            
            {/* Debug Button - Test Backend Connection */}
            <Button 
              onClick={handleTestBackend} 
              disabled={testingBackend}
              variant="outline"
              type="button"
            >
              {testingBackend ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Wifi className="h-4 w-4 mr-2" />}
              {testingBackend ? "Testing..." : "🔌 Test Backend"}
            </Button>
            
            {/* Main Detect Changes Button */}
            <Button 
              onClick={handleDetectChange} 
              disabled={!selectedArea || loadingDetection}
              className="bg-primary hover:bg-primary/90"
            >
              {loadingDetection ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Scan className="h-4 w-4 mr-2" />}
              {loadingDetection ? "Analyzing..." : "🚀 Detect Changes"}
            </Button>
          </div>
          
          {/* Status message if no area selected */}
          {!selectedArea && (
            <div className="mt-3 text-xs text-muted-foreground">
              ⚠️ Please draw a rectangle on the map to select an area first
            </div>
          )}
        </CardContent>
      </Card>

      {/* Map View */}
      <div className="h-[500px] rounded-lg overflow-hidden border border-border">
        <MapView
          selectionMode
          onAreaSelected={(geojson) => {
            setSelectedArea(geojson);
            setChangeResult(null);
            console.log("📍 Area selected:", geojson);
            toast({ title: "Area Selected", description: "Now click 'Detect Changes' to analyze this area." });
          }}
        />
      </div>

      {/* Change Detection Results */}
      {changeResult && (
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
              {changeResult.before_image_url && changeResult.after_image_url ? (
                <BeforeAfterSlider
                  beforeUrl={changeResult.before_image_url}
                  afterUrl={changeResult.after_image_url}
                  beforeLabel={`${sensor === "sentinel-1" ? "SAR" : "Optical"} T1 (${t1Date})`}
                  afterLabel={`${sensor === "sentinel-1" ? "SAR" : "Optical"} T2 (${t2Date})`}
                />
              ) : (
                <div className="aspect-video flex items-center justify-center bg-secondary/30 rounded-lg text-muted-foreground text-sm">
                  🖼️ Before/After images will appear here
                </div>
              )}
            </CardContent>
          </Card>

          {/* Analysis Results */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg">📊 Analysis Results</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Change Percentage and Confidence */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-md bg-secondary">
                    <span className="text-xs text-muted-foreground">📈 Change Detected</span>
                    <p className="text-2xl font-mono font-bold text-warning">{changeResult.change_percentage}%</p>
                  </div>
                  <div className="p-3 rounded-md bg-secondary">
                    <span className="text-xs text-muted-foreground">🎯 Confidence</span>
                    <p className="text-2xl font-mono font-bold text-primary">{changeResult.confidence}%</p>
                  </div>
                </div>
                
                {/* Detected Changes Count */}
                <div className="p-3 rounded-md bg-primary/10">
                  <span className="text-xs text-muted-foreground">📍 Areas of Concern</span>
                  <p className="text-xl font-mono font-bold text-primary">{changeResult.detected_changes} detected</p>
                </div>

                {/* Classifications */}
                {editedClassifications.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">🏷️ Classifications</span>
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
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}