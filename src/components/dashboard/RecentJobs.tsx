import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { getDetectionJobs } from "@/lib/supabase-helpers";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Clock, CheckCircle, Loader2, AlertCircle } from "lucide-react";
import { format } from "date-fns";

const statusConfig: Record<string, { icon: any; className: string }> = {
  pending: { icon: Clock, className: "bg-warning/10 text-warning border-warning/20" },
  processing: { icon: Loader2, className: "bg-info/10 text-info border-info/20" },
  completed: { icon: CheckCircle, className: "bg-success/10 text-success border-success/20" },
  failed: { icon: AlertCircle, className: "bg-critical/10 text-critical border-critical/20" },
};

export default function RecentJobs() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<any[]>([]);

  useEffect(() => {
    if (user) getDetectionJobs(user.id).then(setJobs);
  }, [user]);

  if (jobs.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No detection jobs yet. Start a new scan to begin monitoring.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="text-muted-foreground">Job Name</TableHead>
            <TableHead className="text-muted-foreground">Status</TableHead>
            <TableHead className="text-muted-foreground">Progress</TableHead>
            <TableHead className="text-muted-foreground">Date</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {jobs.map((job) => {
            const config = statusConfig[job.status] ?? statusConfig.pending;
            const Icon = config.icon;
            return (
              <TableRow key={job.id} className="border-border hover:bg-secondary/50">
                <TableCell className="font-medium text-foreground">{job.name}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={config.className}>
                    <Icon className={`h-3 w-3 mr-1 ${job.status === 'processing' ? 'animate-spin' : ''}`} />
                    {job.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="w-24 h-1.5 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${job.progress ?? 0}%` }} />
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">{format(new Date(job.created_at), "MMM dd, yyyy")}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
