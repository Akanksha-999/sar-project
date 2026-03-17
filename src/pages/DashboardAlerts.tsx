import { useState } from "react";
import AlertsTable from "@/components/dashboard/AlertsTable";
import BeforeAfterSlider from "@/components/dashboard/BeforeAfterSlider";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle } from "lucide-react";

export default function DashboardAlerts() {
  const [selectedAlert, setSelectedAlert] = useState<any>(null);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <AlertTriangle className="h-6 w-6 text-warning" />
          Illegal Activity Alerts
        </h2>
        <p className="text-muted-foreground">Detected changes on protected lands</p>
      </div>

      <AlertsTable onViewAlert={setSelectedAlert} />

      <Dialog open={!!selectedAlert} onOpenChange={() => setSelectedAlert(null)}>
        <DialogContent className="max-w-2xl bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedAlert?.title}
              <Badge variant="outline" className="ml-2 capitalize">{selectedAlert?.severity}</Badge>
            </DialogTitle>
          </DialogHeader>
          {selectedAlert?.before_image_url && selectedAlert?.after_image_url && (
            <BeforeAfterSlider
              beforeUrl={selectedAlert.before_image_url}
              afterUrl={selectedAlert.after_image_url}
            />
          )}
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>{selectedAlert?.description ?? "No additional details."}</p>
            {selectedAlert?.change_percentage && (
              <p className="font-mono">Change: <span className="text-warning font-bold">{selectedAlert.change_percentage}%</span></p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}