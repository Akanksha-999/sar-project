import { motion } from "framer-motion";
import { Shield, AlertTriangle, Scan, CheckCircle } from "lucide-react";

interface StatsCardsProps {
  totalRegions: number;
  totalAlerts: number;
  activeScans: number;
  resolvedAlerts: number;
}

const cards = [
  { key: "regions", icon: Shield, label: "Protected Regions", colorClass: "text-primary" },
  { key: "alerts", icon: AlertTriangle, label: "Active Alerts", colorClass: "text-warning" },
  { key: "scans", icon: Scan, label: "Detection Jobs", colorClass: "text-info" },
  { key: "resolved", icon: CheckCircle, label: "Resolved", colorClass: "text-success" },
];

export default function StatsCards({ totalRegions, totalAlerts, activeScans, resolvedAlerts }: StatsCardsProps) {
  const values = [totalRegions, totalAlerts, activeScans, resolvedAlerts];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, i) => (
        <motion.div
          key={card.key}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1 }}
          className="bg-card border border-border rounded-lg p-5 hover:border-primary/30 transition-colors"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{card.label}</span>
            <card.icon className={`h-5 w-5 ${card.colorClass}`} />
          </div>
          <div className="text-3xl font-bold font-mono text-foreground">{values[i]}</div>
        </motion.div>
      ))}
    </div>
  );
}
