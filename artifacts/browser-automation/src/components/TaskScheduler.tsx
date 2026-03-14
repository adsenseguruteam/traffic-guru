import * as React from "react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useGetScheduledTasks, useCreateScheduledTask, useDeleteScheduledTask } from "@workspace/api-client-react";
import { CyberCard, CyberButton, CyberInput, CyberLabel } from "@/components/ui/cyber";
import { Clock, Trash2, CalendarClock } from "lucide-react";
import { format } from "date-fns";

export function TaskScheduler() {
  const { data: tasks = [] } = useGetScheduledTasks();
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["/api/scheduler"] });

  const createMut = useCreateScheduledTask({ mutation: { onSuccess: invalidate } });
  const delMut = useDeleteScheduledTask({ mutation: { onSuccess: invalidate } });

  const [name, setName] = useState("");
  const [datetime, setDatetime] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !datetime) return;
    createMut.mutate({
      data: {
        name,
        scheduledAt: new Date(datetime).toISOString(),
        runNow: false,
        settings: {
          concurrentSessions: 3, delayBetweenUrls: 2000, minRandomWait: 1000, maxRandomWait: 5000,
          scrollSpeed: "medium", headless: true, randomMouseMovement: false, clickInternalLinks: false,
          useProxies: false, rotateProxies: false
        }
      }
    });
    setName("");
    setDatetime("");
  };

  return (
    <CyberCard className="flex flex-col h-full border-accent/30">
      <div className="flex items-center justify-between mb-4 border-b border-border pb-2">
        <h2 className="text-lg font-bold tracking-widest uppercase flex items-center gap-2 glow-text" style={{ textShadow: "0 0 10px var(--color-accent)"}}>
          <CalendarClock className="text-accent" /> CRON Jobs
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 mb-4 pr-2">
        {tasks.length === 0 && (
          <div className="text-center py-4 text-xs font-mono text-muted-foreground">No tasks scheduled</div>
        )}
        {tasks.map(t => (
          <div key={t.id} className="flex flex-col p-2 bg-background border border-border text-xs font-mono group hover:border-accent/50 relative overflow-hidden">
            <div className={`absolute left-0 top-0 bottom-0 w-1 ${t.status === 'pending' ? 'bg-warning' : t.status === 'completed' ? 'bg-[var(--color-success)]' : 'bg-muted'}`} />
            <div className="flex items-center justify-between pl-2">
              <span className="font-bold text-foreground truncate">{t.name}</span>
              <button onClick={() => delMut.mutate({ id: t.id })} className="text-muted-foreground hover:text-[var(--color-error)] opacity-0 group-hover:opacity-100">
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
            <div className="flex items-center gap-2 pl-2 text-muted-foreground mt-1">
              <Clock className="w-3 h-3" />
              <span>{t.scheduledAt ? format(new Date(t.scheduledAt), "MMM dd, HH:mm") : "N/A"}</span>
              <span className="uppercase text-[10px] ml-auto border border-border px-1">{t.status}</span>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleAdd} className="space-y-2 border-t border-border pt-4">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <CyberInput value={name} onChange={e => setName(e.target.value)} placeholder="Task ID..." className="h-8 text-xs" />
          </div>
          <div>
            <CyberInput type="datetime-local" value={datetime} onChange={e => setDatetime(e.target.value)} className="h-8 text-xs" />
          </div>
        </div>
        <CyberButton type="submit" className="w-full h-8 text-xs bg-accent/10 border-accent text-accent hover:bg-accent hover:text-white hover:shadow-[0_0_15px_var(--color-accent)]" disabled={createMut.isPending || !name.trim() || !datetime}>
          Schedule Execution
        </CyberButton>
      </form>
    </CyberCard>
  );
}
