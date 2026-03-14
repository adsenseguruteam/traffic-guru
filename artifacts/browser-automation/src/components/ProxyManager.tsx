import * as React from "react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useGetProxies, useAddProxy, useDeleteProxy, useImportProxies } from "@workspace/api-client-react";
import { CyberCard, CyberButton, CyberInput, CyberSelect, CyberTextarea } from "@/components/ui/cyber";
import { Server, Trash2, Plus, Network } from "lucide-react";
import type { CreateProxyRequestType } from "@workspace/api-client-react";

export function ProxyManager() {
  const { data: proxies = [] } = useGetProxies();
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["/api/proxies"] });

  const addMut = useAddProxy({ mutation: { onSuccess: invalidate } });
  const delMut = useDeleteProxy({ mutation: { onSuccess: invalidate } });
  const importMut = useImportProxies({ mutation: { onSuccess: () => { setImportText(""); invalidate(); } } });

  const [newProxy, setNewProxy] = useState("");
  const [proxyType, setProxyType] = useState<CreateProxyRequestType>("http");
  const [importText, setImportText] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProxy.trim()) return;
    addMut.mutate({ data: { proxy: newProxy, type: proxyType } });
    setNewProxy("");
  };

  return (
    <CyberCard className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4 border-b border-border pb-2">
        <h2 className="text-lg font-bold tracking-widest uppercase flex items-center gap-2 glow-text-secondary">
          <Network className="text-secondary" /> Proxy Nodes
        </h2>
        <span className="font-mono text-xs text-muted-foreground">Active: {proxies.length}</span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 mb-4 pr-2">
        {proxies.length === 0 && (
          <div className="text-center py-4 text-xs font-mono text-muted-foreground">No nodes configured</div>
        )}
        {proxies.map(p => (
          <div key={p.id} className="flex items-center justify-between p-2 bg-background border border-border text-xs font-mono group hover:border-secondary/50">
            <div className="flex items-center gap-2">
              <Server className="w-3 h-3 text-secondary" />
              <span className="uppercase text-muted-foreground">[{p.type}]</span>
              <span className="text-foreground">{p.proxy}</span>
            </div>
            <button onClick={() => delMut.mutate({ id: p.id })} className="text-muted-foreground hover:text-[var(--color-error)] opacity-0 group-hover:opacity-100">
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>

      <div className="space-y-2 border-t border-border pt-4">
        <form onSubmit={handleAdd} className="flex gap-2">
          <CyberSelect value={proxyType} onChange={e => setProxyType(e.target.value as CreateProxyRequestType)} className="w-24 text-xs h-8">
            <option value="http">HTTP</option>
            <option value="socks5">SOCKS5</option>
          </CyberSelect>
          <CyberInput value={newProxy} onChange={e => setNewProxy(e.target.value)} placeholder="ip:port or user:pass@ip:port" className="flex-1 h-8 text-xs" title="One per line for Batch. Examples: 31.59.20.176:6754 or omqowhhq:52usr5qoch3o@31.59.20.176:6754" />
          <CyberButton type="submit" variant="secondary" className="h-8 px-3 text-xs" disabled={addMut.isPending || !newProxy.trim()}>
            <Plus className="w-3 h-3" />
          </CyberButton>
        </form>
        <div className="flex gap-2">
          <CyberTextarea value={importText} onChange={e => setImportText(e.target.value)} placeholder="Paste one proxy per line: ip:port or user:pass@ip:port" className="h-8 min-h-[32px] text-xs py-1" title="One proxy per line. Example: omqowhhq:52usr5qoch3o@31.59.20.176:6754" />
          <CyberButton variant="ghost" className="h-8 text-xs border border-border" onClick={() => importMut.mutate({ data: { text: importText }})} disabled={!importText.trim()}>
            Batch
          </CyberButton>
        </div>
      </div>
    </CyberCard>
  );
}
