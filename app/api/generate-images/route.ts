import { NextRequest, NextResponse } from "next/server";
import { ImageModel, experimental_generateImage as generateImage } from "ai";
import { openai } from "@ai-sdk/openai";
import { fireworks } from "@ai-sdk/fireworks";
import { replicate } from "@ai-sdk/replicate";
import { google } from "@ai-sdk/google";
import { ProviderKey } from "@/lib/provider-config";
import { GenerateImageRequest } from "@/lib/api-types";

const TIMEOUT_MILLIS = 55 * 1000;

interface ProviderConfig {
  createImageModel: (modelId: string) => ImageModel;
  dimensionFormat: "size" | "aspectRatio";
}

const providerConfig: Record<ProviderKey, ProviderConfig> = {
  openai: {
    createImageModel: openai.image,
    dimensionFormat: "size",
  },
  fireworks: {
    createImageModel: fireworks.image,
    dimensionFormat: "aspectRatio",
  },
  replicate: {
    createImageModel: replicate.image,
    dimensionFormat: "size",
  },
  google: {
    createImageModel: google.image,
    dimensionFormat: "aspectRatio",
  },
};

const withTimeout = <T>(
  promise: Promise<T>,
  timeoutMillis: number
): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("Request timed out")), timeoutMillis)
    ),
  ]);
};

function getDimensions(
  format: "size" | "aspectRatio",
  aspectRatioPreference?: "16:9" | "9:16" | "1:1" | "none"
) {
  if (format === "aspectRatio") {
    if (aspectRatioPreference === "16:9") return { aspectRatio: "16:9" };
    if (aspectRatioPreference === "9:16") return { aspectRatio: "9:16" };
    return { aspectRatio: "1:1" };
  } else {
    // OpenAI DALL-E only supports specific sizes: 1024x1024, 1024x1792, 1792x1024
    if (aspectRatioPreference === "16:9") return { size: "1792x1024" };
    if (aspectRatioPreference === "9:16") return { size: "1024x1792" };
    return { size: "1024x1024" };
  }
}

export async function POST(req: NextRequest) {
  const requestId = Math.random().toString(36).substring(7);
  const { prompt, provider, modelId, aspectRatio } =
    (await req.json()) as GenerateImageRequest;

  try {
    if (!prompt || !provider || !modelId || !providerConfig[provider]) {
      const error = "Invalid request parameters";
      console.error(`${error} [requestId=${requestId}]`);
      return NextResponse.json({ error }, { status: 400 });
    }

    const config = providerConfig[provider];
    const startstamp = performance.now();
    const dimensions = getDimensions(config.dimensionFormat, aspectRatio);

    // Filter out some config adjustments dependent on provider restrictions
    const getProviderOptions = () => {
      if (provider === "openai") return {};
      return { seed: Math.floor(Math.random() * 1000000) };
    }

    const generateOptions: any = {
      model: config.createImageModel(modelId),
      prompt,
      ...dimensions,
      ...getProviderOptions(),
    };

    const generatePromise = generateImage(generateOptions).then(({ image, warnings }) => {
      if (warnings && warnings.length > 0) {
        console.warn(
          `Warnings [requestId=${requestId}, provider=${provider}, model=${modelId}]: `,
          warnings
        );
      }
      return {
        provider,
        image: image.base64,
      };
    });

    const result = await withTimeout(generatePromise, TIMEOUT_MILLIS);
    return NextResponse.json(result, {
      status: "image" in result ? 200 : 500,
    });
  } catch (error) {
    console.error(
      `Error generating image [requestId=${requestId}, provider=${provider}, model=${modelId}]: `,
      error
    );
    return NextResponse.json(
      {
        error: "Failed to generate image. Please try again later.",
      },
      { status: 500 }
    );
  }
}
