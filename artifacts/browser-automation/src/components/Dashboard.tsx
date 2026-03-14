import * as React from "react";
import { usePollingAutomationStatus } from "@/hooks/use-polling";
import { CyberCard } from "@/components/ui/cyber";
import { BarChart3, Users, CheckCircle, Globe } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function Dashboard() {
  const { data: status } = usePollingAutomationStatus();

  const metrics = [
    { label: "Active Threads", value: status?.activeSessions || 0, icon: Users, color: "text-primary", glow: "glow-text" },
    { label: "Completed", value: status?.completedSessions || 0, icon: CheckCircle, color: "text-[var(--color-success)]", glow: "text-shadow-[0_0_10px_var(--color-success)]" },
    { label: "URLs Hit", value: status?.totalUrlsProcessed || 0, icon: Globe, color: "text-secondary", glow: "glow-text-secondary" },
    { label: "Target Pool", value: status?.totalUrls || 0, icon: BarChart3, color: "text-muted-foreground", glow: "" },
  ];

  return (
    <div className="grid grid-cols-2 grid-rows-2 gap-4 h-full">
      {metrics.map((m, i) => (
        <CyberCard key={i} className="flex flex-col justify-center items-center text-center p-4">
          <m.icon className={`w-8 h-8 mb-2 opacity-80 ${m.color}`} />
          <div className="text-xs uppercase font-bold tracking-widest text-muted-foreground mb-1">
            {m.label}
          </div>
          <AnimatePresence mode="popLayout">
            <motion.div
              key={m.value}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`text-4xl font-mono font-bold ${m.color} ${m.glow}`}
            >
              {m.value}
            </motion.div>
          </AnimatePresence>
        </CyberCard>
      ))}
    </div>
  );
}
