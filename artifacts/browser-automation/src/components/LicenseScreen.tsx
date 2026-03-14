import * as React from "react";
import { useState } from "react";
import { useActivateLicense, useGetLicenseStatus } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { CyberButton, CyberInput, CyberCard } from "@/components/ui/cyber";
import { Shield, Key, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";

export function LicenseGuard({ children }: { children: React.ReactNode }) {
  const { data: status, isLoading, isError } = useGetLicenseStatus();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center scanlines">
        <div className="flex flex-col items-center gap-4 text-primary animate-pulse">
          <Shield className="w-16 h-16" />
          <h2 className="text-2xl font-bold tracking-widest uppercase">Initializing System...</h2>
        </div>
      </div>
    );
  }

  if (isError || !status?.activated) {
    return <LicenseActivationScreen />;
  }

  return <>{children}</>;
}

function LicenseActivationScreen() {
  const [key, setKey] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const queryClient = useQueryClient();
  const activateMutation = useActivateLicense({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/license/status"] });
      },
      onError: (err: any) => {
        setErrorMsg(err?.message || "Invalid license key provided. Access denied.");
      }
    }
  });

  const handleActivate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!key.trim()) return;
    setErrorMsg("");
    activateMutation.mutate({ data: { key } });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden scanlines">
      {/* Background Decor */}
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
        <img 
          src={`${import.meta.env.BASE_URL}images/cyber-bg.png`} 
          alt="Cyber Background" 
          className="w-full h-full object-cover"
        />
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="z-10 w-full max-w-md"
      >
        <CyberCard className="border-primary/50 shadow-[0_0_30px_rgba(0,255,255,0.15)]">
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-20 h-20 bg-card border-2 border-primary rounded-full flex items-center justify-center mb-4 shadow-[0_0_20px_rgba(0,255,255,0.4)]">
              <Shield className="w-10 h-10 text-primary" />
            </div>
            <h1 className="text-3xl font-bold text-foreground tracking-widest uppercase glow-text">
              System Locked
            </h1>
            <p className="text-muted-foreground mt-2 font-mono text-sm">
              Valid license key required to access automation deck.
            </p>
          </div>

          <form onSubmit={handleActivate} className="space-y-6">
            <div className="space-y-2">
              <div className="relative">
                <Key className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                <CyberInput 
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                  placeholder="XXXX-XXXX-XXXX-XXXX" 
                  className="pl-10 text-center tracking-[0.2em] text-lg uppercase"
                  autoFocus
                />
              </div>
              {errorMsg && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="flex items-center gap-2 text-[var(--color-error)] text-sm font-mono mt-2"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>{errorMsg}</span>
                </motion.div>
              )}
            </div>

            <CyberButton 
              type="submit" 
              className="w-full h-12 text-lg" 
              disabled={activateMutation.isPending || !key.trim()}
            >
              {activateMutation.isPending ? "Verifying..." : "Authenticate"}
            </CyberButton>
          </form>
        </CyberCard>
      </motion.div>
    </div>
  );
}
