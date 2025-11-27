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

// --- Mock Data Store ---

const MOCK_MODELS: Model[] = [
  { model_id: "auto-ensemble-v1", display_name: "Auto Ensemble", description: "Daily SKU forecasting using ensemble methods" },
  { model_id: "volume-driver-v1", display_name: "Volume Driver", description: "Hourly inbound/outbound workload prediction" },
  { model_id: "promo-impact-v2", display_name: "Promo Impact", description: "Event-based lift estimation for promotions" },
];

// Store configs in memory
const MOCK_CONFIGS: Record<string, ModelConfig> = {
  "auto-ensemble-v1": {
    config_id: "cfg-1",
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

// --- API Client ---

export const api = {
  getModels: async (): Promise<Model[]> => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return MOCK_MODELS;
  },

  getConfig: async (modelId: string, clientId: string, siteId: string): Promise<ModelConfig | null> => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    // In a real app, we'd filter by client/site. Here we just return the mock if key exists for demo.
    // For the 3rd model, we return null to simulate unconfigured.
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
};
