import * as React from "react";
import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { usePollingLogs } from "@/hooks/use-polling";
import { useClearLogs, useSaveLogs } from "@workspace/api-client-react";
import { CyberButton } from "@/components/ui/cyber";
import { Terminal, Trash2, Download, ChevronDown } from "lucide-react";
import { format } from "date-fns";

export function LiveLogs() {
  const { data: logs = [] } = usePollingLogs(300);
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["/api/logs"] });

  const clearMut = useClearLogs({ mutation: { onSuccess: invalidate } });
  const saveMut = useSaveLogs();

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'info': return 'text-primary';
      case 'warn': return 'text-warning';
      case 'error': return 'text-[var(--color-error)]';
      case 'success': return 'text-[var(--color-success)]';
      default: return 'text-muted-foreground';
    }
  };

  return (
    <div className="flex flex-col h-full bg-black border-t-2 border-primary/50 relative overflow-hidden">
      {/* Top toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-card border-b border-border z-10">
        <div className="flex items-center gap-2 text-sm font-bold tracking-widest uppercase text-muted-foreground">
          <Terminal className="w-4 h-4 text-primary" /> System Output
        </div>
        <div className="flex gap-2">
          <CyberButton variant="ghost" className="h-6 text-xs px-2" onClick={() => clearMut.mutate()}>
            <Trash2 className="w-3 h-3 mr-1" /> Purge
          </CyberButton>
          <CyberButton variant="ghost" className="h-6 text-xs px-2" onClick={() => saveMut.mutate()}>
            <Download className="w-3 h-3 mr-1" /> Dump
          </CyberButton>
        </div>
      </div>

      {/* Log Console */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed space-y-1 scanlines">
        {logs.length === 0 && (
          <div className="text-muted-foreground/50 italic">Waiting for telemetry...</div>
        )}
        {logs.map((log) => (
          <div key={log.id} className="flex items-start gap-3 hover:bg-white/5 px-1 -mx-1 rounded transition-colors">
            <span className="text-muted-foreground opacity-50 shrink-0 select-none">
              [{format(new Date(log.timestamp), "HH:mm:ss.SSS")}]
            </span>
            <span className={`uppercase font-bold shrink-0 w-16 ${getLevelColor(log.level)}`}>
              {log.level}
            </span>
            <span className="text-foreground break-all">
              {log.message}
              {log.url && <span className="text-primary/70 ml-2 border-b border-primary/30 pb-[1px]">{log.url}</span>}
            </span>
          </div>
        ))}
      </div>

      <div className="absolute bottom-2 right-4 pointer-events-none opacity-50 animate-bounce text-primary">
        <ChevronDown className="w-4 h-4" />
      </div>
    </div>
  );
}
