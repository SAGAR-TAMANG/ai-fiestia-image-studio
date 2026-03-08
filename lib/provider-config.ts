export type ProviderKey = "replicate" | "openai" | "fireworks" | "google";
export type ModelMode = "performance" | "quality";

export const PROVIDERS: Record<
  ProviderKey,
  {
    displayName: string;
    iconPath: string; // We'll map these temporarily to lucide icons or simple text since we might not have the SVGs
    color: string;
    models: string[];
  }
> = {
  replicate: {
    displayName: "Replicate",
    iconPath: "/provider-icons/replicate.svg",
    color: "from-purple-500 to-blue-500",
    models: [
      "black-forest-labs/flux-1.1-pro",
      "black-forest-labs/flux-1.1-pro-ultra",
      "black-forest-labs/flux-schnell",
      "ideogram-ai/ideogram-v2",
      "recraft-ai/recraft-v3",
      "stability-ai/stable-diffusion-3.5-large",
    ],
  },
  openai: {
    displayName: "OpenAI",
    iconPath: "/provider-icons/openai.svg",
    color: "from-blue-500 to-cyan-500",
    models: ["dall-e-2", "dall-e-3"],
  },
  fireworks: {
    displayName: "Fireworks",
    iconPath: "/provider-icons/fireworks.svg",
    color: "from-orange-500 to-red-500",
    models: [
      "accounts/fireworks/models/flux-1-dev-fp8",
      "accounts/fireworks/models/flux-1-schnell-fp8",
      "accounts/fireworks/models/stable-diffusion-xl-1024-v1-0",
    ],
  },
  google: {
    displayName: "Gemini",
    iconPath: "/provider-icons/google.svg",
    color: "from-green-500 to-emerald-500",
    models: ["imagen-4.0-fast-generate-001", "imagen-4.0-generate-001"],
  },
};

export const MODEL_CONFIGS: Record<ModelMode, Record<ProviderKey, string>> = {
  performance: {
    replicate: "stability-ai/stable-diffusion-3.5-large",
    openai: "dall-e-2",
    fireworks: "accounts/fireworks/models/flux-1-schnell-fp8",
    google: "imagen-4.0-fast-generate-001",
  },
  quality: {
    replicate: "black-forest-labs/flux-1.1-pro",
    openai: "dall-e-3",
    fireworks: "accounts/fireworks/models/flux-1-dev-fp8",
    google: "imagen-4.0-generate-001",
  },
};

export const PROVIDER_ORDER: ProviderKey[] = [
  "replicate",
  "openai",
  "fireworks",
  "google",
];

export const initializeProviderRecord = <T>(defaultValue?: T) =>
  Object.fromEntries(
    PROVIDER_ORDER.map((key) => [key, defaultValue])
  ) as Record<ProviderKey, T>;
