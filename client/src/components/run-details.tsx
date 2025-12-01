import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { 
  X, 
  Download,
  ArrowLeft,
  Table as TableIcon,
  LineChart,
  Database
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/mock-api";
import { 
  ResponsiveContainer, 
  LineChart as RechartsLineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  Legend,
  Area 
} from "recharts";

interface RunDetailsPageProps {
  runId: string;
  onBack: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RunDetailsPage({ runId, onBack, open, onOpenChange }: RunDetailsPageProps) {
  const [activeTab, setActiveTab] = useState("results");
  const [selectedEntity, setSelectedEntity] = useState("all");

  const { data: runDetails, isLoading } = useQuery({
    queryKey: ["run-details", runId],
    queryFn: () => api.getRunDetails(runId),
    enabled: open,
  });

  const handleDownload = () => {
    // Mock download logic
    const header = "Timestamp,Horizon,Predicted,Lower,Upper,Actual\n";
    const rows = runDetails?.forecast_rows.map(row => 
      `${row.timestamp},${row.horizon},${row.predicted},${row.lower},${row.upper},${row.actual}`
    ).join("\n");
    
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `forecast_run_${runId}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl w-full h-[90vh] flex flex-col p-0 bg-slate-50/50 dark:bg-slate-900/50 backdrop-blur-xl">
        
        {/* Header */}
        <div className="px-6 py-4 border-b bg-background/80 backdrop-blur-md flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={onBack} className="h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <DialogTitle className="flex items-center gap-2 text-lg">
                Run Details
                <span className="font-mono text-sm font-normal text-muted-foreground bg-secondary px-2 py-0.5 rounded">
                  {runId}
                </span>
              </DialogTitle>
              <div className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                {isLoading ? (
                  <Skeleton className="h-4 w-32" />
                ) : (
                  <>
                    <span>Status: <span className="font-medium text-green-600">{runDetails?.status}</span></span>
                    <span className="text-muted-foreground/30">|</span>
                    <span>Started: {runDetails?.started_at ? format(new Date(runDetails.started_at), "MMM dd, HH:mm") : "-"}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
             <Button variant="outline" size="sm" onClick={handleDownload}>
               <Download className="h-3.5 w-3.5 mr-2" />
               Export CSV
             </Button>
             <DialogClose asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <X className="h-4 w-4" />
                </Button>
             </DialogClose>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-hidden p-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
            <div className="flex items-center justify-between mb-4 shrink-0">
              <TabsList>
                <TabsTrigger value="results" className="flex items-center gap-2">
                  <TableIcon className="h-4 w-4" /> Results
                </TabsTrigger>
                <TabsTrigger value="graph" className="flex items-center gap-2">
                  <LineChart className="h-4 w-4" /> Graph
                </TabsTrigger>
              </TabsList>

              {activeTab === "graph" && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Entity:</span>
                  <Select value={selectedEntity} onValueChange={setSelectedEntity}>
                    <SelectTrigger className="w-[180px] h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All (Aggregated)</SelectItem>
                      <SelectItem value="sku-1">SKU-12345</SelectItem>
                      <SelectItem value="sku-2">SKU-67890</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {isLoading ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="space-y-4 text-center">
                   <Skeleton className="h-12 w-12 rounded-full mx-auto" />
                   <p className="text-sm text-muted-foreground">Loading run data...</p>
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-hidden rounded-md border bg-card">
                <TabsContent value="results" className="h-full m-0 p-0">
                  <div className="h-full overflow-auto">
                    <Table>
                      <TableHeader className="sticky top-0 bg-card z-10 shadow-sm">
                        <TableRow>
                          <TableHead className="w-[180px]">Timestamp</TableHead>
                          <TableHead>Horizon</TableHead>
                          <TableHead className="text-right">Predicted</TableHead>
                          <TableHead className="text-right text-muted-foreground">Lower Bound</TableHead>
                          <TableHead className="text-right text-muted-foreground">Upper Bound</TableHead>
                          <TableHead className="text-right font-medium">Actual</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {runDetails?.forecast_rows.map((row, i) => (
                          <TableRow key={i} className="hover:bg-muted/50">
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {format(new Date(row.timestamp), "yyyy-MM-dd HH:mm")}
                            </TableCell>
                            <TableCell>{row.horizon}</TableCell>
                            <TableCell className="text-right font-medium">{row.predicted.toLocaleString()}</TableCell>
                            <TableCell className="text-right text-muted-foreground text-xs">{row.lower.toLocaleString(undefined, {maximumFractionDigits: 1})}</TableCell>
                            <TableCell className="text-right text-muted-foreground text-xs">{row.upper.toLocaleString(undefined, {maximumFractionDigits: 1})}</TableCell>
                            <TableCell className="text-right">{row.actual.toLocaleString()}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </TabsContent>

                <TabsContent value="graph" className="h-full m-0 p-6">
                  <div className="h-full w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsLineChart data={runDetails?.forecast_rows}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis 
                          dataKey="timestamp" 
                          tickFormatter={(val) => format(new Date(val), "dd MMM")}
                          stroke="hsl(var(--muted-foreground))"
                          tick={{fontSize: 12}}
                          tickLine={false}
                          axisLine={false}
                          dy={10}
                        />
                        <YAxis 
                          stroke="hsl(var(--muted-foreground))"
                          tick={{fontSize: 12}}
                          tickLine={false}
                          axisLine={false}
                          dx={-10}
                        />
                        <RechartsTooltip 
                          contentStyle={{ 
                            backgroundColor: 'hsl(var(--popover))', 
                            borderColor: 'hsl(var(--border))',
                            borderRadius: 'var(--radius)',
                            boxShadow: 'var(--shadow-md)'
                          }}
                          labelFormatter={(label) => format(new Date(label), "MMM dd, HH:mm")}
                        />
                        <Legend />
                        
                        {/* Confidence Interval Area */}
                        {/* Note: Recharts doesn't support simple "Area between lines" easily without custom shapes or composed charts. 
                            For simplicity in this mock, we'll just plot lines, but ideally this is a shaded area. 
                            A trick is to stack areas, but here we'll just keep it as lines for the prototype speed. */}
                        
                        <Line 
                          type="monotone" 
                          dataKey="actual" 
                          name="Actuals" 
                          stroke="hsl(var(--muted-foreground))" 
                          strokeWidth={2} 
                          dot={false} 
                        />
                        <Line 
                          type="monotone" 
                          dataKey="predicted" 
                          name="Forecast Median" 
                          stroke="hsl(var(--primary))" 
                          strokeWidth={2} 
                          dot={{r: 3, strokeWidth: 2}} 
                          activeDot={{r: 5}}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="upper" 
                          name="Upper Bound" 
                          stroke="hsl(var(--primary))" 
                          strokeWidth={1} 
                          strokeDasharray="5 5" 
                          strokeOpacity={0.5}
                          dot={false} 
                        />
                        <Line 
                          type="monotone" 
                          dataKey="lower" 
                          name="Lower Bound" 
                          stroke="hsl(var(--primary))" 
                          strokeWidth={1} 
                          strokeDasharray="5 5" 
                          strokeOpacity={0.5}
                          dot={false} 
                        />
                      </RechartsLineChart>
                    </ResponsiveContainer>
                  </div>
                </TabsContent>
              </div>
            )}
          </Tabs>
        </div>

      </DialogContent>
    </Dialog>
  );
}
