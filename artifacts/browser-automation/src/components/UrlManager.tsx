import * as React from "react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetUrls, useCreateUrl, useUpdateUrl, useDeleteUrl, 
  useImportUrls, useExportUrls 
} from "@workspace/api-client-react";
import { CyberButton, CyberInput, CyberCard, CyberSwitch, CyberTextarea } from "@/components/ui/cyber";
import { Trash2, Plus, Download, Upload, Link as LinkIcon, Check } from "lucide-react";
import { format } from "date-fns";

export function UrlManager() {
  const { data: urls = [], isLoading } = useGetUrls();
  const queryClient = useQueryClient();
  
  const [newUrl, setNewUrl] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [importText, setImportText] = useState("");

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["/api/urls"] });

  const createMut = useCreateUrl({ mutation: { onSuccess: () => { setNewUrl(""); invalidate(); } } });
  const updateMut = useUpdateUrl({ mutation: { onSuccess: invalidate } });
  const deleteMut = useDeleteUrl({ mutation: { onSuccess: invalidate } });
  const importMut = useImportUrls({ mutation: { onSuccess: () => { setIsImporting(false); setImportText(""); invalidate(); } } });
  const exportQuery = useExportUrls({ query: { enabled: false } }); // manual trigger

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) return;
    createMut.mutate({ data: { url: newUrl } });
  };

  const handleExport = async () => {
    try {
      const res = await exportQuery.refetch();
      if (res.data?.text) {
        navigator.clipboard.writeText(res.data.text);
        alert(`Exported ${res.data.count} URLs to clipboard!`);
      }
    } catch (e) {
      console.error("Export failed", e);
    }
  };

  return (
    <div className="flex flex-col h-full bg-card/50 border-r border-border">
      <div className="p-4 border-b border-border bg-card">
        <h2 className="text-xl font-bold tracking-widest uppercase flex items-center gap-2 glow-text">
          <LinkIcon className="text-primary" /> Target URLs
        </h2>
        <div className="text-xs text-muted-foreground mt-1 font-mono">
          Total: {urls.length} | Active: {urls.filter(u => u.enabled).length}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {isLoading && <div className="text-center py-4 font-mono text-muted-foreground animate-pulse">Loading vectors...</div>}
        
        {urls.length === 0 && !isLoading && (
          <div className="text-center py-8 text-muted-foreground font-mono opacity-50">
            No targets configured.
          </div>
        )}

        {urls.map((url) => (
          <div key={url.id} className="group flex flex-col p-3 bg-background border border-border hover:border-primary/50 transition-colors">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3 overflow-hidden">
                <CyberSwitch 
                  checked={url.enabled} 
                  onChange={(c) => updateMut.mutate({ id: url.id, data: { enabled: c } })}
                />
                <span className="font-mono text-sm truncate text-foreground" title={url.url}>
                  {url.url}
                </span>
              </div>
              <button 
                onClick={() => deleteMut.mutate({ id: url.id })}
                className="text-muted-foreground hover:text-[var(--color-error)] opacity-0 group-hover:opacity-100 transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
              <span>Visits: <span className="text-primary">{url.visitCount}</span></span>
              <span>{url.lastVisited ? format(new Date(url.lastVisited), "HH:mm:ss") : "Never"}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-border bg-card space-y-4">
        {isImporting ? (
          <div className="space-y-2">
            <CyberTextarea 
              placeholder="Paste URLs here, one per line..." 
              value={importText}
              onChange={e => setImportText(e.target.value)}
              className="h-32 text-xs"
            />
            <div className="flex gap-2">
              <CyberButton 
                variant="primary" 
                className="flex-1 text-xs" 
                onClick={() => importMut.mutate({ data: { text: importText } })}
                disabled={!importText.trim() || importMut.isPending}
              >
                <Check className="w-4 h-4 mr-2" /> Import
              </CyberButton>
              <CyberButton 
                variant="ghost" 
                className="text-xs px-3" 
                onClick={() => setIsImporting(false)}
              >
                Cancel
              </CyberButton>
            </div>
          </div>
        ) : (
          <>
            <form onSubmit={handleAdd} className="flex gap-2">
              <CyberInput 
                placeholder="https://..." 
                value={newUrl}
                onChange={e => setNewUrl(e.target.value)}
                className="flex-1 text-xs"
              />
              <CyberButton type="submit" className="px-3" disabled={createMut.isPending || !newUrl.trim()}>
                <Plus className="w-4 h-4" />
              </CyberButton>
            </form>
            <div className="flex gap-2">
              <CyberButton variant="ghost" className="flex-1 text-xs border border-border" onClick={() => setIsImporting(true)}>
                <Upload className="w-4 h-4 mr-2" /> Import
              </CyberButton>
              <CyberButton variant="ghost" className="flex-1 text-xs border border-border" onClick={handleExport}>
                <Download className="w-4 h-4 mr-2" /> Export
              </CyberButton>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
