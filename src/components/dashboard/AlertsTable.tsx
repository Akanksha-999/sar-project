import { useState, useEffect } from "react";
import { getAlerts } from "@/lib/supabase-helpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Eye, AlertTriangle, AlertCircle, Info } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";

interface Alert {
  id: string;
  severity: string;
  title: string;
  description: string | null;
  change_percentage: number | null;
  status: string;
  created_at: string;
  before_image_url: string | null;
  after_image_url: string | null;
  detection_jobs: { name: string } | null;
}

interface AlertsTableProps {
  jobId?: string;
  onViewAlert?: (alert: Alert) => void;
}

const severityConfig: Record<string, { icon: any; className: string }> = {
  critical: { icon: AlertCircle, className: "bg-critical/10 text-critical border-critical/20" },
  warning: { icon: AlertTriangle, className: "bg-warning/10 text-warning border-warning/20" },
  info: { icon: Info, className: "bg-info/10 text-info border-info/20" },
};

export default function AlertsTable({ jobId, onViewAlert }: AlertsTableProps) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAlerts(jobId).then((data) => {
      setAlerts(data as any);
      setLoading(false);
    });
  }, [jobId]);

  if (loading) return <div className="text-muted-foreground text-center py-12">Loading alerts...</div>;

  if (alerts.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-30" />
        <p>No alerts found. Run a detection scan to generate alerts.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="text-muted-foreground">Severity</TableHead>
            <TableHead className="text-muted-foreground">Title</TableHead>
            <TableHead className="text-muted-foreground">Job</TableHead>
            <TableHead className="text-muted-foreground">Change %</TableHead>
            <TableHead className="text-muted-foreground">Status</TableHead>
            <TableHead className="text-muted-foreground">Date</TableHead>
            <TableHead className="text-muted-foreground w-10"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {alerts.map((alert, i) => {
            const config = severityConfig[alert.severity] ?? severityConfig.info;
            const Icon = config.icon;
            return (
              <motion.tr
                key={alert.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="border-border hover:bg-secondary/50"
              >
                <TableCell>
                  <Badge variant="outline" className={config.className}>
                    <Icon className="h-3 w-3 mr-1" />
                    {alert.severity}
                  </Badge>
                </TableCell>
                <TableCell className="font-medium text-foreground">{alert.title}</TableCell>
                <TableCell className="text-muted-foreground text-sm">{(alert.detection_jobs as any)?.name ?? "—"}</TableCell>
                <TableCell className="font-mono text-sm">{alert.change_percentage ? `${alert.change_percentage}%` : "—"}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-xs">{alert.status}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">{format(new Date(alert.created_at), "MMM dd, yyyy")}</TableCell>
                <TableCell>
                  <Button size="icon" variant="ghost" onClick={() => onViewAlert?.(alert)} className="h-8 w-8 text-muted-foreground hover:text-primary">
                    <Eye className="h-4 w-4" />
                  </Button>
                </TableCell>
              </motion.tr>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
