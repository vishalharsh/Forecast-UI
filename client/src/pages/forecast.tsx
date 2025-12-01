import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { 
  LayoutGrid, 
  Settings, 
  Play, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  MoreHorizontal, 
  Calendar,
  Clock,
  Database,
  User,
  ChevronDown,
  Search,
  Eye
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { api, Model, ModelConfig, DataHealth } from "@/lib/mock-api";
import { ModelViewPanel } from "@/components/model-view-panel";

// --- Helper Components ---


const StatusBadge = ({ status }: { status: "OK" | "WARN" | "FAIL" | "NONE" }) => {
  if (status === "OK") return <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border-green-200 shadow-none">OK</Badge>;
  if (status === "WARN") return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100 border-yellow-200 shadow-none">WARN</Badge>;
  if (status === "FAIL") return <Badge className="bg-red-100 text-red-800 hover:bg-red-100 border-red-200 shadow-none">FAIL</Badge>;
  return <Badge variant="outline" className="text-muted-foreground">None</Badge>;
};

// --- Form Schema ---

const configSchema = z.object({
  enabled: z.boolean(),
  entity_type: z.enum(["item", "volume_driver"]),
  entity_definition: z.enum(["sku", "sku_channel", "inbound", "outbound"]),
  time_granularity: z.enum(["daily", "weekly", "hourly"]),
  horizon: z.coerce.number().min(1),
  horizon_unit: z.enum(["days", "weeks", "hours"]),
  history_window: z.coerce.number().min(1),
  history_window_unit: z.enum(["months", "days"]),
  schedule_frequency: z.enum(["daily", "weekly", "manual"]),
  schedule_time_utc: z.string().optional(),
  schedule_day_of_week: z.coerce.number().min(0).max(6).optional(),
  run_owner_email: z.string().email("Invalid email address"),
  dataset_identifier: z.string().optional(),
}).refine((data) => {
  if (data.schedule_frequency !== "manual" && !data.schedule_time_utc) {
    return false;
  }
  return true;
}, {
  message: "Schedule time is required for automatic schedules",
  path: ["schedule_time_utc"],
});

// --- Main Page Component ---

export default function ForecastPage() {
  const [selectedClient, setSelectedClient] = useState("client-123");
  const [selectedSite, setSelectedSite] = useState("site-01");
  const [configureModel, setConfigureModel] = useState<Model | null>(null);
  const [viewModel, setViewModel] = useState<Model | null>(null);
  const [runModel, setRunModel] = useState<Model | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Data Fetching
  const { data: models, isLoading: isLoadingModels } = useQuery({
    queryKey: ["models"],
    queryFn: api.getModels,
  });

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      {/* Header / Nav */}

      <header className="border-b bg-card sticky top-0 z-10">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 font-semibold text-lg tracking-tight">
              <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center text-primary-foreground">
                <LayoutGrid className="w-5 h-5" />
              </div>
              GXO IQ <span className="text-muted-foreground font-normal">Forecast</span>
            </div>

            <Separator orientation="vertical" className="h-6" />

            {/* Scope Selectors */}
            <div className="flex items-center gap-3">
              <Select value={selectedClient} onValueChange={setSelectedClient}>
                <SelectTrigger className="w-[180px] h-9 bg-secondary/50 border-0 focus:ring-1 focus:ring-ring">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <User className="w-3 h-3" />
                    <span className="font-medium text-foreground">Client A</span>
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="client-123">Client A (Retail)</SelectItem>
                  <SelectItem value="client-456">Client B (Tech)</SelectItem>
                </SelectContent>
              </Select>

              <Select value={selectedSite} onValueChange={setSelectedSite}>
                <SelectTrigger className="w-[180px] h-9 bg-secondary/50 border-0 focus:ring-1 focus:ring-ring">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Database className="w-3 h-3" />
                    <span className="font-medium text-foreground">Site 01 (East)</span>
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="site-01">Site 01 (East)</SelectItem>
                  <SelectItem value="site-02">Site 02 (West)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs font-medium">
              JD
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Forecast Models</h1>
            <p className="text-muted-foreground mt-1">Manage and configure ML forecasting models for the selected site.</p>
          </div>
          <div className="flex gap-2">
             <div className="relative">
               <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
               <Input placeholder="Filter models..." className="pl-9 w-[250px]" />
             </div>
          </div>
        </div>

        {/* Models List */}
        <Card className="border-none shadow-sm bg-card/50 backdrop-blur-sm">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-b-slate-100 dark:border-b-slate-800">
                <TableHead className="w-[300px]">Model Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-[150px]">Configured</TableHead>
                <TableHead className="w-[150px]">Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingModels ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">Loading models...</TableCell>
                </TableRow>
              ) : models?.map((model) => (
                <ModelRow 
                  key={model.model_id} 
                  model={model} 
                  clientId={selectedClient} 
                  siteId={selectedSite}
                  onConfigure={() => setConfigureModel(model)}
                  onView={() => setViewModel(model)}
                  onRun={() => setRunModel(model)}
                />
              ))}
            </TableBody>
          </Table>
        </Card>
      </main>

      {/* Modals */}
      {configureModel && (
        <ConfigureModal 
          open={!!configureModel} 
          onOpenChange={(open) => !open && setConfigureModel(null)}
          model={configureModel}
          clientId={selectedClient}
          siteId={selectedSite}
        />
      )}

      {viewModel && (
        <ModelViewPanel
          open={!!viewModel}
          onOpenChange={(open) => !open && setViewModel(null)}
          model={viewModel}
          clientId={selectedClient}
          siteId={selectedSite}
        />
      )}

      {runModel && (
        <RunConfirmationModal
          open={!!runModel}
          onOpenChange={(open) => !open && setRunModel(null)}
          model={runModel}
          clientId={selectedClient}
          siteId={selectedSite}
        />
      )}
    </div>
  );
}

// --- Sub-Components ---

function ModelRow({ 
  model, 
  clientId, 
  siteId, 
  onConfigure, 
  onView,
  onRun 
}: { 
  model: Model; 
  clientId: string; 
  siteId: string; 
  onConfigure: () => void; 
  onView: () => void;
  onRun: () => void;
}) {
  const { data: config, isLoading } = useQuery({
    queryKey: ["config", model.model_id, clientId, siteId],
    queryFn: () => api.getConfig(model.model_id, clientId, siteId),
  });

  const isConfigured = !!config;
  const isEnabled = config?.enabled ?? false;

  return (
    <TableRow className="group cursor-pointer" onDoubleClick={onView}>
      <TableCell className="font-medium">
        <div className="flex flex-col">
          <span className="text-foreground font-semibold group-hover:text-primary transition-colors">{model.display_name}</span>
          <span className="text-xs text-muted-foreground font-mono mt-0.5">{model.model_id}</span>
        </div>
      </TableCell>
      <TableCell className="text-muted-foreground">{model.description}</TableCell>
      <TableCell>
        {isLoading ? (
          <span className="w-4 h-4 rounded-full bg-secondary animate-pulse block" />
        ) : isConfigured ? (
          <div className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 font-medium">
            <CheckCircle2 className="w-4 h-4" />
            Yes
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
             <div className="w-4 h-4 rounded-full border-2 border-muted" />
             No
          </div>
        )}
      </TableCell>
      <TableCell>
        {isConfigured && (
          <Badge variant={isEnabled ? "default" : "secondary"} className={isEnabled ? "bg-green-600 hover:bg-green-700" : ""}>
            {isEnabled ? "Enabled" : "Disabled"}
          </Badge>
        )}
      </TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-2 opacity-100 transition-opacity">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={(e) => { e.stopPropagation(); onConfigure(); }} 
            data-testid={`btn-configure-${model.model_id}`}
          >
            <Settings className="w-3.5 h-3.5 mr-2" />
            Configure
          </Button>
          <Button 
            variant="default" 
            size="sm" 
            onClick={(e) => { e.stopPropagation(); onView(); }} 
            className="bg-blue-600 hover:bg-blue-700"
            data-testid={`btn-view-${model.model_id}`}
          >
            <Eye className="w-3.5 h-3.5 mr-2" />
            View Model
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function ConfigureModal({ 
  open, 
  onOpenChange, 
  model, 
  clientId, 
  siteId 
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void; 
  model: Model; 
  clientId: string; 
  siteId: string;
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: existingConfig, isLoading } = useQuery({
    queryKey: ["config", model.model_id, clientId, siteId],
    queryFn: () => api.getConfig(model.model_id, clientId, siteId),
  });

  const form = useForm<z.infer<typeof configSchema>>({
    resolver: zodResolver(configSchema),
    defaultValues: {
      enabled: false,
      entity_type: "item",
      entity_definition: "sku",
      time_granularity: "daily",
      horizon: 12,
      horizon_unit: "weeks",
      history_window: 12,
      history_window_unit: "months",
      schedule_frequency: "daily",
      schedule_time_utc: "00:00",
      schedule_day_of_week: 1, // Monday
      run_owner_email: "",
      dataset_identifier: undefined,
    },
  });

  // Reset form when existing config loads
  useEffect(() => {
    if (existingConfig) {
      form.reset(existingConfig);
    }
  }, [existingConfig, form]);

  const saveMutation = useMutation({
    mutationFn: (data: ModelConfig) => api.saveConfig(model.model_id, data),
    onSuccess: () => {
      // Invalidate all config queries to ensure the list updates
      queryClient.invalidateQueries({ queryKey: ["config"] });
      toast({
        title: "Configuration Saved",
        description: `${model.display_name} settings have been updated.`,
      });
      onOpenChange(false);
    },
  });

  const onSubmit = (data: z.infer<typeof configSchema>) => {
    saveMutation.mutate(data as ModelConfig);
  };

  // Dynamic options logic
  const entityType = form.watch("entity_type");
  const scheduleFreq = form.watch("schedule_frequency");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="px-6 py-4 border-b">
          <DialogTitle>Configure: {model.display_name}</DialogTitle>
          <DialogDescription>
            Set parameters for {clientId} / {siteId}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          {isLoading ? (
            <div className="p-8 flex justify-center">Loading config...</div>
          ) : (
            <Form {...form}>
              <form id="config-form" onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col h-full max-h-[80vh]">
                <ScrollArea className="flex-1 p-6">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-6">
                    
                    {/* Left Column: Settings */}
                    <div className="lg:col-span-2 space-y-6">
                      
                      <FormField
                        control={form.control}
                        name="enabled"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 bg-secondary/20">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Enable Model</FormLabel>
                              <FormDescription>
                                Allow this model to be scheduled and run.
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="entity_type"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Entity Type</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select type" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="item">Item</SelectItem>
                                  <SelectItem value="volume_driver">Volume Driver</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormDescription className="text-xs">Target object for forecasting</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="entity_definition"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Entity Definition</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select definition" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {entityType === "item" ? (
                                    <>
                                      <SelectItem value="sku">SKU</SelectItem>
                                      <SelectItem value="sku_channel">SKU + Channel</SelectItem>
                                    </>
                                  ) : (
                                    <>
                                      <SelectItem value="inbound">Inbound</SelectItem>
                                      <SelectItem value="outbound">Outbound</SelectItem>
                                    </>
                                  )}
                                </SelectContent>
                              </Select>
                              <FormDescription className="text-xs">Granularity of the entity</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <Separator />

                      <div className="grid grid-cols-3 gap-4">
                        <FormField
                          control={form.control}
                          name="time_granularity"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Granularity</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="daily">Daily</SelectItem>
                                  <SelectItem value="weekly">Weekly</SelectItem>
                                  {entityType === "volume_driver" && <SelectItem value="hourly">Hourly</SelectItem>}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="horizon"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Horizon</FormLabel>
                              <div className="flex gap-2">
                                <FormControl>
                                  <Input type="number" {...field} className="w-20" />
                                </FormControl>
                                <Controller
                                  control={form.control}
                                  name="horizon_unit"
                                  render={({ field: unitField }) => (
                                    <Select onValueChange={unitField.onChange} value={unitField.value}>
                                      <SelectTrigger className="flex-1">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="days">Days</SelectItem>
                                        <SelectItem value="weeks">Weeks</SelectItem>
                                        <SelectItem value="hours">Hours</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  )}
                                />
                              </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="history_window"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>History</FormLabel>
                              <div className="flex gap-2">
                                <FormControl>
                                  <Input type="number" {...field} className="w-20" />
                                </FormControl>
                                <Controller
                                  control={form.control}
                                  name="history_window_unit"
                                  render={({ field: unitField }) => (
                                    <Select onValueChange={unitField.onChange} value={unitField.value}>
                                      <SelectTrigger className="flex-1">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="days">Days</SelectItem>
                                        <SelectItem value="months">Months</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  )}
                                />
                              </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <Separator />

                      <div className="space-y-4">
                        <h3 className="text-sm font-medium flex items-center gap-2">
                          <Clock className="w-4 h-4" /> Schedule
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="schedule_frequency"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Frequency</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="manual">Manual Only</SelectItem>
                                    <SelectItem value="daily">Daily</SelectItem>
                                    <SelectItem value="weekly">Weekly</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          {scheduleFreq !== "manual" && (
                            <FormField
                              control={form.control}
                              name="schedule_time_utc"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Time (UTC)</FormLabel>
                                  <FormControl>
                                    <Input type="time" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}

                          {scheduleFreq === "weekly" && (
                            <FormField
                              control={form.control}
                              name="schedule_day_of_week"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Day of Week</FormLabel>
                                  <Select onValueChange={(v) => field.onChange(parseInt(v))} value={field.value?.toString()}>
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select day" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="1">Monday</SelectItem>
                                      <SelectItem value="2">Tuesday</SelectItem>
                                      <SelectItem value="3">Wednesday</SelectItem>
                                      <SelectItem value="4">Thursday</SelectItem>
                                      <SelectItem value="5">Friday</SelectItem>
                                      <SelectItem value="6">Saturday</SelectItem>
                                      <SelectItem value="0">Sunday</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}
                        </div>
                        
                        <FormField
                            control={form.control}
                            name="run_owner_email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Owner Email</FormLabel>
                                <FormControl>
                                  <Input placeholder="email@company.com" {...field} />
                                </FormControl>
                                <FormDescription>
                                  Notifications will be sent here.
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                      </div>
                    </div>

                    {/* Right Column: Data Health */}
                    <div className="lg:col-span-1">
                      <DataHealthPanel 
                        datasetId={form.watch("dataset_identifier")}
                        modelId={model.model_id}
                        onDatasetGenerated={(id) => form.setValue("dataset_identifier", id, { shouldDirty: true })}
                      />
                    </div>
                  </div>
                </ScrollArea>
                
                <DialogFooter className="p-4 border-t bg-background">
                  <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saveMutation.isPending}>
                    {saveMutation.isPending ? "Saving..." : "Save Configuration"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DataHealthPanel({ 
  datasetId, 
  modelId,
  onDatasetGenerated 
}: { 
  datasetId?: string; 
  modelId: string;
  onDatasetGenerated: (id: string) => void;
}) {
  const { data: health, isLoading, refetch } = useQuery({
    queryKey: ["data-health", datasetId],
    queryFn: () => api.getDataHealth(datasetId!),
    enabled: !!datasetId,
  });

  const generateMutation = useMutation({
    mutationFn: () => api.generateDataset(modelId),
    onSuccess: (data) => {
      onDatasetGenerated(data.dataset_identifier);
      // Invalidate isn't strictly needed if we pass the new ID to the query, but good practice
    }
  });

  return (
    <Card className="h-full border-dashed bg-secondary/10">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Data Health</CardTitle>
      </CardHeader>
      <CardContent>
        {!datasetId ? (
          <div className="flex flex-col items-center justify-center py-8 text-center space-y-3">
            <Database className="w-8 h-8 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">No dataset linked.</p>
            <Button 
              size="sm" 
              variant="secondary" 
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isPending}
            >
              {generateMutation.isPending ? "Generating..." : "Generate Dataset"}
            </Button>
          </div>
        ) : isLoading ? (
          <div className="py-8 text-center text-sm text-muted-foreground">Checking health...</div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Status</span>
              <StatusBadge status={health?.health_status || "NONE"} />
            </div>
            
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground block">Dataset ID</span>
              <code className="text-xs block truncate bg-background p-1 rounded border" title={datasetId}>{datasetId}</code>
            </div>

            {health && (
              <>
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground block">Row Count</span>
                  <span className="text-sm font-mono">{health.row_count.toLocaleString()}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground block">Range</span>
                  <span className="text-xs font-mono block">{health.earliest_date}</span>
                  <span className="text-xs font-mono block text-muted-foreground text-center">to</span>
                  <span className="text-xs font-mono block">{health.latest_date}</span>
                </div>
              </>
            )}

            {health?.health_status === "FAIL" && (
               <div className="p-2 bg-red-50 border border-red-100 rounded text-xs text-red-600">
                 Dataset validation failed. Model execution will be blocked.
               </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RunConfirmationModal({
  open,
  onOpenChange,
  model,
  clientId,
  siteId
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  model: Model;
  clientId: string;
  siteId: string;
}) {
  const { toast } = useToast();
  const { data: config } = useQuery({
    queryKey: ["config", model.model_id, clientId, siteId],
    queryFn: () => api.getConfig(model.model_id, clientId, siteId),
  });
  
  const { data: health } = useQuery({
    queryKey: ["data-health", config?.dataset_identifier],
    queryFn: () => api.getDataHealth(config!.dataset_identifier!),
    enabled: !!config?.dataset_identifier,
  });

  const runMutation = useMutation({
    mutationFn: () => api.runModel(model.model_id),
    onSuccess: (data) => {
      toast({
        title: "Run Started",
        description: `Run ID: ${data.run_id}. You can check status in the Runs tab.`,
        action: <Button variant="outline" size="sm">View Status</Button>
      });
      onOpenChange(false);
    }
  });

  const isHealthOk = health?.health_status === "OK";
  const [forceRun, setForceRun] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Run Model: {model.display_name}</DialogTitle>
          <DialogDescription>
            Are you sure you want to trigger an immediate run?
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4">
          <div className="bg-secondary/30 p-3 rounded-md space-y-2 text-sm">
             <div className="flex justify-between">
                <span className="text-muted-foreground">Scope:</span>
                <span className="font-medium">{clientId} / {siteId}</span>
             </div>
             <div className="flex justify-between">
                <span className="text-muted-foreground">Entity:</span>
                <span className="font-medium">{config?.entity_type} ({config?.entity_definition})</span>
             </div>
             <div className="flex justify-between">
                <span className="text-muted-foreground">Horizon:</span>
                <span className="font-medium">{config?.horizon} {config?.horizon_unit}</span>
             </div>
          </div>

          {!isHealthOk && (
            <div className="flex flex-col gap-3 p-3 border border-yellow-200 bg-yellow-50 rounded-md">
              <div className="flex items-start gap-2 text-yellow-800">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <div className="text-sm">
                  <p className="font-medium">Data Health Warning</p>
                  <p className="text-xs mt-1">The dataset for this model is not in a healthy state ({health?.health_status}). Results may be inaccurate.</p>
                </div>
              </div>
              <div className="flex items-center gap-2 ml-7">
                <Switch id="force-run" checked={forceRun} onCheckedChange={setForceRun} />
                <label htmlFor="force-run" className="text-xs font-medium cursor-pointer">I understand, run anyway</label>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button 
            onClick={() => runMutation.mutate()} 
            disabled={runMutation.isPending || (!isHealthOk && !forceRun)}
          >
            {runMutation.isPending ? "Starting..." : "Confirm Run"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
