import * as React from "react";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useStartAutomation, useStopAutomation, usePauseAutomation, useResumeAutomation 
} from "@workspace/api-client-react";
import { usePollingAutomationStatus } from "@/hooks/use-polling";
import { CyberButton, CyberCard, CyberLabel, CyberInput, CyberSwitch, CyberSelect } from "@/components/ui/cyber";
import { Play, Square, Pause, PlayCircle, Settings, Activity } from "lucide-react";
import type { AutomationSettings, AutomationSettingsScrollSpeed } from "@workspace/api-client-react";

export function AutomationControls() {
  const { data: status } = usePollingAutomationStatus();
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["/api/automation/status"] });

  const startMut = useStartAutomation({ mutation: { onSuccess: invalidate } });
  const stopMut = useStopAutomation({ mutation: { onSuccess: invalidate } });
  const pauseMut = usePauseAutomation({ mutation: { onSuccess: invalidate } });
  const resumeMut = useResumeAutomation({ mutation: { onSuccess: invalidate } });

  const state = status?.state || "idle";
  const isRunning = state === "running";
  const isPaused = state === "paused";
  const isIdle = state === "idle";

  // Default settings
  const [settings, setSettings] = useState<AutomationSettings>({
    concurrentSessions: 3,
    delayBetweenUrls: 2000,
    minRandomWait: 1000,
    maxRandomWait: 5000,
    scrollSpeed: "medium",
    headless: true,
    randomMouseMovement: true,
    clickInternalLinks: false,
    useProxies: false,
    rotateProxies: false
  });

  // Sync settings when loaded
  useEffect(() => {
    if (status?.settings && (state === 'running' || state === 'paused')) {
      setSettings(status.settings);
    }
  }, [status?.settings, state]);

  const handleStart = () => startMut.mutate({ data: settings });

  return (
    <CyberCard className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-6 border-b border-border pb-4">
        <h2 className="text-xl font-bold tracking-widest uppercase flex items-center gap-2 glow-text">
          <Activity className="text-primary" /> Command Deck
        </h2>
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${isRunning ? 'bg-primary shadow-[0_0_10px_var(--color-primary)] animate-pulse' : isPaused ? 'bg-warning' : 'bg-muted-foreground'}`} />
          <span className="font-mono text-sm uppercase tracking-widest text-muted-foreground">{state}</span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-8">
        <CyberButton 
          variant="primary" 
          className="h-16 text-xl flex-col gap-1"
          disabled={!isIdle || startMut.isPending}
          onClick={handleStart}
        >
          <Play className="w-6 h-6" /> <span className="text-xs">ENGAGE</span>
        </CyberButton>
        <CyberButton 
          variant="secondary" 
          className="h-16 text-xl flex-col gap-1"
          disabled={!isRunning || pauseMut.isPending}
          onClick={() => pauseMut.mutate()}
        >
          <Pause className="w-6 h-6" /> <span className="text-xs">HALT</span>
        </CyberButton>
        <CyberButton 
          variant="primary" 
          className="h-16 text-xl flex-col gap-1 border-primary/50"
          disabled={!isPaused || resumeMut.isPending}
          onClick={() => resumeMut.mutate()}
        >
          <PlayCircle className="w-6 h-6" /> <span className="text-xs">RESUME</span>
        </CyberButton>
        <CyberButton 
          variant="danger" 
          className="h-16 text-xl flex-col gap-1"
          disabled={isIdle || stopMut.isPending}
          onClick={() => stopMut.mutate()}
        >
          <Square className="w-6 h-6" /> <span className="text-xs">ABORT</span>
        </CyberButton>
      </div>

      <div className="flex-1 overflow-y-auto pr-2">
        <div className="flex items-center gap-2 mb-4 text-muted-foreground font-bold uppercase tracking-wider text-sm border-b border-border/50 pb-2">
          <Settings className="w-4 h-4" /> Parameters
        </div>
        
        <div className="grid grid-cols-2 gap-x-6 gap-y-4">
          <div>
            <CyberLabel>Concurrent Sessions</CyberLabel>
            <CyberInput 
              type="number" min="1" max="20" 
              value={settings.concurrentSessions}
              onChange={e => setSettings({...settings, concurrentSessions: parseInt(e.target.value)})}
              disabled={!isIdle}
            />
          </div>
          <div>
            <CyberLabel>Delay Between URLs (ms)</CyberLabel>
            <CyberInput 
              type="number" step="500"
              value={settings.delayBetweenUrls}
              onChange={e => setSettings({...settings, delayBetweenUrls: parseInt(e.target.value)})}
              disabled={!isIdle}
            />
          </div>
          <div>
            <CyberLabel>Min Random Wait (ms)</CyberLabel>
            <CyberInput 
              type="number" step="100"
              value={settings.minRandomWait}
              onChange={e => setSettings({...settings, minRandomWait: parseInt(e.target.value)})}
              disabled={!isIdle}
            />
          </div>
          <div>
            <CyberLabel>Max Random Wait (ms)</CyberLabel>
            <CyberInput 
              type="number" step="100"
              value={settings.maxRandomWait}
              onChange={e => setSettings({...settings, maxRandomWait: parseInt(e.target.value)})}
              disabled={!isIdle}
            />
          </div>
          <div className="col-span-2">
            <CyberLabel>Scroll Speed</CyberLabel>
            <CyberSelect 
              value={settings.scrollSpeed}
              onChange={e => setSettings({...settings, scrollSpeed: e.target.value as AutomationSettingsScrollSpeed})}
              disabled={!isIdle}
            >
              <option value="slow">SLOW_SCAN</option>
              <option value="medium">NORMAL_PACE</option>
              <option value="fast">OVERDRIVE</option>
            </CyberSelect>
          </div>
          
          <div className="col-span-2 grid grid-cols-2 gap-4 mt-2 p-4 border border-border/50 bg-background/50">
            <div className="flex items-center justify-between">
              <CyberLabel className="mb-0">Headless Mode</CyberLabel>
              <CyberSwitch checked={settings.headless} onChange={c => setSettings({...settings, headless: c})} disabled={!isIdle} />
            </div>
            <div className="flex items-center justify-between">
              <CyberLabel className="mb-0">Ghost Mouse</CyberLabel>
              <CyberSwitch checked={settings.randomMouseMovement} onChange={c => setSettings({...settings, randomMouseMovement: c})} disabled={!isIdle} />
            </div>
            <div className="flex items-center justify-between">
              <CyberLabel className="mb-0">Deep Links</CyberLabel>
              <CyberSwitch checked={settings.clickInternalLinks} onChange={c => setSettings({...settings, clickInternalLinks: c})} disabled={!isIdle} />
            </div>
            <div className="flex items-center justify-between">
              <CyberLabel className="mb-0">Proxy Net</CyberLabel>
              <CyberSwitch checked={settings.useProxies} onChange={c => setSettings({...settings, useProxies: c})} disabled={!isIdle} />
            </div>
            <div className="flex items-center justify-between">
              <CyberLabel className="mb-0">Rotate Proxies</CyberLabel>
              <CyberSwitch checked={settings.rotateProxies} onChange={c => setSettings({...settings, rotateProxies: c})} disabled={!isIdle || !settings.useProxies} />
            </div>
          </div>
        </div>
      </div>
    </CyberCard>
  );
}
