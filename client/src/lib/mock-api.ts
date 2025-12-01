import { useState, useEffect } from "react";

// --- Types ---

export type Model = {
  model_id: string;
  display_name: string;
  description: string;
};

export type EntityType = "item" | "volume_driver";
export type EntityDefinition = "sku" | "sku_channel" | "inbound" | "outbound";
export type TimeGranularity = "daily" | "weekly" | "hourly";
export type HorizonUnit = "days" | "weeks" | "hours";
export type HistoryWindowUnit = "months" | "days";
export type ScheduleFrequency = "daily" | "weekly" | "manual";
export type DataHealthStatus = "OK" | "WARN" | "FAIL";
export type RunStatus = "COMPLETE" | "FAILED" | "RUNNING";

export type ModelConfig = {
  config_id?: string;
  enabled: boolean;
  entity_type: EntityType;
  entity_definition: EntityDefinition;
  time_granularity: TimeGranularity;
  horizon: number;
  horizon_unit: HorizonUnit;
  history_window: number;
  history_window_unit: HistoryWindowUnit;
  schedule_frequency: ScheduleFrequency;
  schedule_time_utc?: string;
  schedule_day_of_week?: number; // 0-6 (Sunday-Saturday)
  run_owner_email: string;
  dataset_identifier?: string;
  // Extended for View Model panel
  last_run_at?: string;
  data_health?: {
    status: DataHealthStatus;
    row_count: number;
    earliest_date: string;
    latest_date: string;
  };
};

export type DataHealth = {
  health_status: DataHealthStatus;
  row_count: number;
  earliest_date: string;
  latest_date: string;
};

export type RunResponse = {
  run_id: string;
  status_endpoint: string;
};

export type RunSummary = {
  run_id: string;
  run_date: string;
  entities: number;
  status: RunStatus;
  metrics: {
    mape: number | null;
    rmse: number | null;
  };
};

export type RunDetails = {
  run_id: string;
  config_id: string;
  status: RunStatus;
  started_at: string;
  finished_at: string;
  metrics: {
    mape: number;
    rmse: number;
    mae: number;
    bias: number;
    coverage_p90: number;
  };
  forecast_rows: ForecastRow[];
};

export type ForecastRow = {
  timestamp: string;
  horizon: number;
  predicted: number;
  lower: number;
  upper: number;
  actual: number;
};

// --- Mock Data Store ---

const MOCK_MODELS: Model[] = [
  { model_id: "auto-ensemble-v1", display_name: "Auto Ensemble", description: "Daily SKU forecasting using ensemble methods" },
  { model_id: "volume-driver-v1", display_name: "Volume Driver", description: "Hourly inbound/outbound workload prediction" },
  { model_id: "promo-impact-v2", display_name: "Promo Impact", description: "Event-based lift estimation for promotions" },
];

// Store configs in memory
const MOCK_CONFIGS: Record<string, ModelConfig> = {
  "auto-ensemble-v1": {
    config_id: "cfg-1224567",
    enabled: true,
    entity_type: "item",
    entity_definition: "sku_channel",
    time_granularity: "daily",
    horizon: 12,
    horizon_unit: "weeks",
    history_window: 12,
    history_window_unit: "months",
    schedule_frequency: "daily",
    schedule_time_utc: "02:00:00",
    run_owner_email: "ops@example.com",
    dataset_identifier: "GXO_FORECASTS.CLIENT123_SITE01_DEMAND_DAILY_V1",
    last_run_at: "2024-04-12T02:00:00Z",
    data_health: {
      status: "OK",
      row_count: 15420,
      earliest_date: "2023-01-01",
      latest_date: "2024-05-01",
    }
  },
  "volume-driver-v1": {
    config_id: "cfg-2",
    enabled: false,
    entity_type: "volume_driver",
    entity_definition: "inbound",
    time_granularity: "hourly",
    horizon: 48,
    horizon_unit: "hours",
    history_window: 30,
    history_window_unit: "days",
    schedule_frequency: "manual",
    run_owner_email: "planner@example.com",
    dataset_identifier: "GXO_FORECASTS.CLIENT123_SITE01_VOL_HOURLY_V1",
    data_health: {
      status: "FAIL",
      row_count: 0,
      earliest_date: "",
      latest_date: "",
    }
  },
};

const MOCK_DATASETS: Record<string, DataHealth> = {
  "GXO_FORECASTS.CLIENT123_SITE01_DEMAND_DAILY_V1": {
    health_status: "OK",
    row_count: 15420,
    earliest_date: "2023-01-01",
    latest_date: "2024-05-01",
  },
  "GXO_FORECASTS.CLIENT123_SITE01_VOL_HOURLY_V1": {
    health_status: "FAIL",
    row_count: 0,
    earliest_date: "",
    latest_date: "",
  },
};

const MOCK_RUNS: RunSummary[] = [
  { run_id: "run-20240412-01", run_date: "2024-04-12T02:00:00Z", entities: 52, status: "COMPLETE", metrics: { mape: 5.9, rmse: 1427.3 } },
  { run_id: "run-20240405-01", run_date: "2024-04-05T02:00:00Z", entities: 41, status: "COMPLETE", metrics: { mape: 6.1, rmse: 1501.2 } },
  { run_id: "run-20240329-01", run_date: "2024-03-29T02:00:00Z", entities: 50, status: "COMPLETE", metrics: { mape: 6.4, rmse: 1389.8 } },
  { run_id: "run-20240322-01", run_date: "2024-03-22T02:00:00Z", entities: 48, status: "FAILED", metrics: { mape: null, rmse: null } }
];

const MOCK_RUN_DETAILS: RunDetails = {
  run_id: "run-20240412-01",
  config_id: "cfg-1224567",
  status: "COMPLETE",
  started_at: "2024-04-12T01:00:00Z",
  finished_at: "2024-04-12T02:10:00Z",
  metrics: { mape: 5.9, rmse: 1427.3, mae: 819.5, bias: 0.3, coverage_p90: 94.7 },
  forecast_rows: [
    { timestamp: "2024-04-10T00:00:00Z", horizon: 12, predicted: 1845, lower: 1299.9, upper: 1806, actual: 1820 },
    { timestamp: "2024-04-10T01:00:00Z", horizon: 11, predicted: 1873, lower: 1294.0, upper: 1675, actual: 1852 },
    { timestamp: "2024-04-10T02:00:00Z", horizon: 10, predicted: 1813, lower: 1292.2, upper: 1705, actual: 1772 },
    { timestamp: "2024-04-10T03:00:00Z", horizon: 9, predicted: 1750, lower: 1200.0, upper: 1800, actual: 1760 },
    { timestamp: "2024-04-10T04:00:00Z", horizon: 8, predicted: 1600, lower: 1100.0, upper: 1700, actual: 1620 },
    { timestamp: "2024-04-10T05:00:00Z", horizon: 7, predicted: 1500, lower: 1000.0, upper: 1600, actual: 1480 },
    { timestamp: "2024-04-10T06:00:00Z", horizon: 6, predicted: 1900, lower: 1300.0, upper: 2000, actual: 1920 },
    { timestamp: "2024-04-10T07:00:00Z", horizon: 5, predicted: 2100, lower: 1500.0, upper: 2200, actual: 2080 },
    { timestamp: "2024-04-10T08:00:00Z", horizon: 4, predicted: 2200, lower: 1600.0, upper: 2300, actual: 2150 },
    { timestamp: "2024-04-10T09:00:00Z", horizon: 3, predicted: 2300, lower: 1700.0, upper: 2400, actual: 2280 },
  ]
};

// --- API Client ---

export const api = {
  getModels: async (): Promise<Model[]> => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return MOCK_MODELS;
  },

  getConfig: async (modelId: string, clientId: string, siteId: string): Promise<ModelConfig | null> => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (modelId === "promo-impact-v2") return null;
    return MOCK_CONFIGS[modelId] || null;
  },

  saveConfig: async (modelId: string, config: ModelConfig): Promise<{ config_id: string; dataset_identifier?: string }> => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    const configId = config.config_id || `cfg-${Math.random().toString(36).substr(2, 9)}`;
    MOCK_CONFIGS[modelId] = { ...config, config_id: configId };
    return { config_id: configId, dataset_identifier: config.dataset_identifier };
  },

  generateDataset: async (modelId: string): Promise<{ dataset_identifier: string; dataset_version: string }> => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const id = `GXO_GEN_${modelId.toUpperCase()}_${Date.now()}`;
    MOCK_DATASETS[id] = {
      health_status: "OK",
      row_count: 5000,
      earliest_date: "2024-01-01",
      latest_date: "2024-06-01",
    };
    return { dataset_identifier: id, dataset_version: "v1" };
  },

  getDataHealth: async (datasetIdentifier: string): Promise<DataHealth> => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return (
      MOCK_DATASETS[datasetIdentifier] || {
        health_status: "WARN",
        row_count: 0,
        earliest_date: "N/A",
        latest_date: "N/A",
      }
    );
  },

  runModel: async (modelId: string): Promise<RunResponse> => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return {
      run_id: `run-${Date.now()}`,
      status_endpoint: `/api/v1/run/status/${Date.now()}`,
    };
  },

  getRecentRuns: async (configId: string): Promise<RunSummary[]> => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    // Filter runs based on config ID in a real app
    return MOCK_RUNS;
  },

  getRunDetails: async (runId: string): Promise<RunDetails> => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return MOCK_RUN_DETAILS;
  },
  
  getUserInfo: async () => {
     await new Promise((resolve) => setTimeout(resolve, 200));
     return { permissions: ["forecast_view", "forecast_run"] };
  }
};
