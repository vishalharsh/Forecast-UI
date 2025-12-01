import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { 
  X, 
  Calendar, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Clock, 
  Copy,
  ChevronRight,
  LineChart,
  Table as TableIcon,
  Download
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetClose } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { api, Model, ModelConfig, RunSummary } from "@/lib/mock-api";
import { useToast } from "@/hooks/use-toast";
import { RunDetailsPage } from "./run-details";

interface ModelViewPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  model: Model;
  clientId: string;
  siteId: string;
}

export function ModelViewPanel({ open, onOpenChange, model, clientId, siteId }: ModelViewPanelProps) {
  const { toast } = useToast();
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);

  // Fetch Config
  const { data: config, isLoading: isLoadingConfig } = useQuery({
    queryKey: ["config", model.model_id, clientId, siteId],
    queryFn: () => api.getConfig(model.model_id, clientId, siteId),
    enabled: open,
  });

  // Fetch Recent Runs (only if config exists)
  const { data: runs, isLoading: isLoadingRuns } = useQuery({
    queryKey: ["runs", config?.config_id],
    queryFn: () => api.getRecentRuns(config!.config_id!),
    enabled: open && !!config?.config_id,
  });

  // Fetch Runs Details for KPIs (simulated from latest run)
  const { data: latestRunDetails, isLoading: isLoadingKPIs } = useQuery({
    queryKey: ["run-details-latest", runs?.[0]?.run_id],
    queryFn: () => api.getRunDetails(runs![0].run_id),
    enabled: !!runs && runs.length > 0,
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard", duration: 1500 });
  };

  if (selectedRunId) {
    return (
      <RunDetailsPage 
        runId={selectedRunId} 
        onBack={() => setSelectedRunId(null)} 
        open={!!selectedRunId}
        onOpenChange={(open) => !open && setSelectedRunId(null)}
      />
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl p-0 flex flex-col bg-slate-50/50 dark:bg-slate-900/50 backdrop-blur-xl">
        
        {/* Header */}
        <div className="px-6 py-4 border-b bg-background/80 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center justify-between mb-1">
            <SheetTitle className="text-xl font-semibold flex items-center gap-2">
              View Model: {model.display_name}
              <span className="text-xs font-normal text-muted-foreground bg-secondary px-2 py-0.5 rounded-md font-mono">
                {model.model_id}
              </span>
            </SheetTitle>
            <SheetClose asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <X className="h-4 w-4" />
              </Button>
            </SheetClose>
          </div>
          <SheetDescription className="text-xs font-medium text-muted-foreground flex items-center gap-2">
            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300 rounded border border-blue-100 dark:border-blue-800">
              {clientId}
            </span>
            <span className="text-muted-foreground/40">/</span>
            <span>{siteId}</span>
          </SheetDescription>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-6 space-y-8">
            
            {/* Meta Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Status</span>
                <div>
                  {isLoadingConfig ? (
                    <Skeleton className="h-5 w-16" />
                  ) : (
                    <Badge variant={config?.enabled ? "default" : "secondary"} className={config?.enabled ? "bg-green-600" : ""}>
                      {config?.enabled ? "Enabled" : "Disabled"}
                    </Badge>
                  )}
                </div>
              </div>
              
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Horizon</span>
                <div className="font-medium">
                  {isLoadingConfig ? <Skeleton className="h-5 w-12" /> : `${config?.horizon} ${config?.horizon_unit}`}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Granularity</span>
                <div className="font-medium capitalize">
                  {isLoadingConfig ? <Skeleton className="h-5 w-16" /> : config?.time_granularity}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Last Run</span>
                <div className="font-medium font-mono text-xs">
                  {isLoadingConfig ? <Skeleton className="h-5 w-24" /> : config?.last_run_at ? format(new Date(config.last_run_at), "MMM dd, HH:mm") : "Never"}
                </div>
              </div>

              <div className="col-span-2 sm:col-span-4 pt-2">
                <div className="flex items-center gap-2 text-xs text-muted-foreground bg-secondary/30 p-2 rounded border border-dashed">
                  <span className="font-medium uppercase tracking-wider text-[10px]">Dataset ID:</span>
                  <code className="font-mono flex-1 truncate" title={config?.dataset_identifier}>
                    {config?.dataset_identifier || "N/A"}
                  </code>
                  {config?.dataset_identifier && (
                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => copyToClipboard(config.dataset_identifier!)}>
                      <Copy className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Data Health Fail Banner */}
            {config?.data_health?.status === "FAIL" && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4 flex items-center justify-between text-red-800">
                <div className="flex items-center gap-3">
                  <XCircle className="h-5 w-5" />
                  <div className="text-sm font-medium">
                    Dataset health: FAIL — no forecasts available.
                  </div>
                </div>
                <Button size="sm" variant="outline" className="bg-white border-red-200 hover:bg-red-50 text-red-700 h-8">
                  Generate dataset
                </Button>
              </div>
            )}

            {/* KPI Row */}
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                Model Accuracy
                <span className="text-xs font-normal text-muted-foreground">(Last Run)</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                <KPICard title="MAPE" value={latestRunDetails?.metrics.mape} suffix="%" loading={isLoadingKPIs} tooltip="Mean Absolute Percentage Error" />
                <KPICard title="RMSE" value={latestRunDetails?.metrics.rmse} loading={isLoadingKPIs} />
                <KPICard title="MAE" value={latestRunDetails?.metrics.mae} loading={isLoadingKPIs} />
                <KPICard title="Bias" value={latestRunDetails?.metrics.bias} suffix="%" loading={isLoadingKPIs} />
                <KPICard title="Coverage P90" value={latestRunDetails?.metrics.coverage_p90} suffix="%" loading={isLoadingKPIs} />
              </div>
            </div>

            {/* Main Body: Two Columns */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6 h-full">
              
              {/* Left Column: Forecast Results Preview (60%) */}
              <div className="md:col-span-3 space-y-4">
                <Card className="h-full border shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Accuracy Trend</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {/* Placeholder for Sparkline */}
                    <div className="h-32 w-full bg-secondary/20 rounded-md flex items-center justify-center border border-dashed">
                      <LineChart className="h-8 w-8 text-muted-foreground/30" />
                      <span className="ml-2 text-xs text-muted-foreground">Accuracy trend visualization</span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column: Recent Runs (40%) */}
              <div className="md:col-span-2">
                <Card className="h-full border shadow-sm flex flex-col">
                  <CardHeader className="pb-3 border-b">
                    <CardTitle className="text-sm font-medium">Recent Runs</CardTitle>
                  </CardHeader>
                  <ScrollArea className="flex-1 max-h-[400px]">
                    <div className="divide-y">
                      {isLoadingRuns ? (
                        Array(4).fill(0).map((_, i) => (
                          <div key={i} className="p-4 space-y-2">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-3 w-full" />
                          </div>
                        ))
                      ) : runs?.map((run) => (
                        <div 
                          key={run.run_id} 
                          className="p-3 hover:bg-secondary/50 transition-colors cursor-pointer group"
                          onClick={() => setSelectedRunId(run.run_id)}
                          onDoubleClick={() => setSelectedRunId(run.run_id)}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <StatusIcon status={run.status} />
                              <span className="text-xs font-medium font-mono text-muted-foreground">
                                {format(new Date(run.run_date), "MMM dd")}
                              </span>
                            </div>
                            {run.metrics.mape !== null && (
                              <Badge variant="outline" className="text-[10px] h-5 px-1.5">
                                MAPE {run.metrics.mape}%
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                              {run.entities} entities
                            </span>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRunId(run.run_id);
                              }}
                            >
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                      {runs?.length === 0 && (
                        <div className="p-8 text-center text-xs text-muted-foreground">
                          No runs found.
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </Card>
              </div>
            </div>

          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

// --- Helper Components ---

function KPICard({ title, value, suffix = "", loading, tooltip }: { title: string; value?: number | null; suffix?: string; loading?: boolean; tooltip?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Card className="shadow-sm bg-card/50">
          <CardContent className="p-3">
            <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider truncate" title={title}>
              {title}
            </div>
            <div className="text-lg font-bold mt-1 tracking-tight text-foreground">
              {loading ? <Skeleton className="h-6 w-12" /> : value !== undefined && value !== null ? `${value}${suffix}` : "--"}
            </div>
          </CardContent>
        </Card>
      </TooltipTrigger>
      {tooltip && <TooltipContent>{tooltip}</TooltipContent>}
    </Tooltip>
  );
}

function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case "COMPLETE":
      return <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />;
    case "FAILED":
      return <XCircle className="h-3.5 w-3.5 text-red-500" />;
    case "RUNNING":
      return <Clock className="h-3.5 w-3.5 text-blue-500 animate-pulse" />;
    default:
      return <div className="h-3.5 w-3.5 rounded-full bg-slate-200" />;
  }
}
