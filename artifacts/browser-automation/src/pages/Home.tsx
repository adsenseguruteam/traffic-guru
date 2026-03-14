import * as React from "react";
import { UrlManager } from "@/components/UrlManager";
import { AutomationControls } from "@/components/AutomationPanel";
import { Dashboard } from "@/components/Dashboard";
import { ProxyManager } from "@/components/ProxyManager";
import { TaskScheduler } from "@/components/TaskScheduler";
import { LiveLogs } from "@/components/LiveLogs";

export default function Home() {
  return (
    <div className="flex h-screen w-full bg-background text-foreground overflow-hidden">
      {/* Left Panel: URL Manager */}
      <div className="w-[320px] flex-shrink-0 z-10 relative shadow-[5px_0_15px_rgba(0,0,0,0.5)]">
        <UrlManager />
      </div>

      {/* Right Area: Split vertically */}
      <div className="flex-1 flex flex-col min-w-0 z-0 relative">
        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Top Row: Dashboard & Controls */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 h-[400px]">
            <Dashboard />
            <AutomationControls />
          </div>
          
          {/* Bottom Row: Proxies & Scheduler */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 h-[300px]">
            <ProxyManager />
            <TaskScheduler />
          </div>
        </div>

        {/* Bottom Panel: Logs */}
        <div className="h-[250px] flex-shrink-0">
          <LiveLogs />
        </div>
      </div>
    </div>
  );
}
