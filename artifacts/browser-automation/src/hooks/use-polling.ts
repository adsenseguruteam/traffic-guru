import { useGetAutomationStatus, useGetLogs } from "@workspace/api-client-react";

// Wrapper hooks for specific polling behavior

export function usePollingAutomationStatus() {
  return useGetAutomationStatus({
    query: {
      refetchInterval: 2000, // Poll every 2 seconds
    }
  });
}

export function usePollingLogs(limit: number = 200) {
  return useGetLogs(
    { limit },
    {
      query: {
        refetchInterval: 1000, // Poll every 1 second
      }
    }
  );
}
