import { ProviderKey } from "./provider-config";

export interface GenerateImageRequest {
  prompt: string;
  provider: ProviderKey;
  modelId: string;
  aspectRatio?: "16:9" | "9:16" | "1:1" | "none";
}

export interface ImageResult {
  provider: ProviderKey;
  image: string | null;
  modelId: string;
}

export interface ImageError {
  provider: ProviderKey;
  message: string;
}

export interface ProviderTiming {
  startTime: number;
  completionTime?: number;
  elapsed?: number;
}
