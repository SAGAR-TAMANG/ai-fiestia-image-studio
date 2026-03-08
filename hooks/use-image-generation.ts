import { useState } from "react";
import { GenerateImageRequest, ImageError, ImageResult, ProviderTiming } from "@/lib/api-types";
import { initializeProviderRecord, ProviderKey } from "@/lib/provider-config";

interface UseImageGenerationReturn {
  images: ImageResult[];
  errors: ImageError[];
  timings: Record<ProviderKey, ProviderTiming>;
  failedProviders: ProviderKey[];
  isLoading: boolean;
  startGeneration: (
    prompt: string,
    providers: ProviderKey[],
    providerToModel: Record<ProviderKey, string>,
    aspectRatio: GenerateImageRequest["aspectRatio"]
  ) => Promise<ImageResult[]>;
  resetState: () => void;
  activePrompt: string;
}

export function useImageGeneration(): UseImageGenerationReturn {
  const [images, setImages] = useState<ImageResult[]>([]);
  const [errors, setErrors] = useState<ImageError[]>([]);
  const [timings, setTimings] = useState<Record<ProviderKey, ProviderTiming>>(
    initializeProviderRecord<ProviderTiming>(),
  );
  const [failedProviders, setFailedProviders] = useState<ProviderKey[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activePrompt, setActivePrompt] = useState("");

  const resetState = () => {
    setImages([]);
    setErrors([]);
    setTimings(initializeProviderRecord<ProviderTiming>());
    setFailedProviders([]);
    setIsLoading(false);
  };

  const startGeneration = async (
    prompt: string,
    providers: ProviderKey[],
    providerToModel: Record<ProviderKey, string>,
    aspectRatio: GenerateImageRequest["aspectRatio"]
  ) => {
    setActivePrompt(prompt);
    try {
      setIsLoading(true);
      // Initialize images array with null values
      setImages(
        providers.map((provider) => ({
          provider,
          image: null,
          modelId: providerToModel[provider],
        })),
      );

      setErrors([]);
      setFailedProviders([]);

      const now = Date.now();
      setTimings(
        Object.fromEntries(
          providers.map((provider) => [provider, { startTime: now }]),
        ) as Record<ProviderKey, ProviderTiming>,
      );

      const generateImage = async (provider: ProviderKey, modelId: string): Promise<ImageResult | null> => {
        const startTime = now;
        try {
          const request: GenerateImageRequest = {
            prompt,
            provider,
            modelId,
            aspectRatio
          };

          const response = await fetch("/api/generate-images", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(request),
          });
          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.error || `Server error: ${response.status}`);
          }

          const completionTime = Date.now();
          const elapsed = completionTime - startTime;
          setTimings((prev) => ({
            ...prev,
            [provider]: {
              startTime,
              completionTime,
              elapsed,
            },
          }));

          const generatedResult = { provider, image: data.image ?? null, modelId };

          setImages((prevImages) =>
            prevImages.map((item) =>
              item.provider === provider ? generatedResult : item,
            ),
          );

          return generatedResult;
        } catch (err) {
          console.error(`Error [provider=${provider}, modelId=${modelId}]:`, err);
          setFailedProviders((prev) => [...prev, provider]);
          setErrors((prev) => [
            ...prev,
            { provider, message: err instanceof Error ? err.message : "An unexpected error occurred" },
          ]);
          setImages((prevImages) =>
            prevImages.map((item) =>
              item.provider === provider ? { ...item, image: null, modelId } : item,
            ),
          );
          return null;
        }
      };

      const fetchPromises = providers.map((provider) => {
        const modelId = providerToModel[provider];
        return generateImage(provider, modelId);
      });

      const results = await Promise.all(fetchPromises);
      return results.filter((res): res is ImageResult => res !== null);
    } catch (error) {
      console.error("Error fetching images:", error);
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  return {
    images,
    errors,
    timings,
    failedProviders,
    isLoading,
    startGeneration,
    resetState,
    activePrompt,
  };
}
