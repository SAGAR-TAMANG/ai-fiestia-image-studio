"use client";

import { useState, useRef, useEffect } from "react";
import { PromptInput } from "@/components/PromptInput";
import { ProviderKey, initializeProviderRecord } from "@/lib/provider-config";
import { Suggestion } from "@/lib/suggestions";
import { useImageGeneration } from "@/hooks/use-image-generation";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ImageResult, GenerateImageRequest } from "@/lib/api-types";
import { cn } from "@/lib/utils";
import { Loader2, Pencil } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string; // The prompt text
  images?: ImageResult[]; // If role = assistant, the generated images
  isLoading?: boolean;
}

export function ChatInterface({
  suggestions,
}: {
  suggestions: Suggestion[];
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [aspectRatio, setAspectRatio] = useState<GenerateImageRequest["aspectRatio"]>("none");
  const [enabledProviders, setEnabledProviders] = useState(
    initializeProviderRecord(true)
  );
  const [isEnhancing, setIsEnhancing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { isLoading, startGeneration, errors } = useImageGeneration();

  const handleToggleProvider = (provider: ProviderKey) => {
    setEnabledProviders((prev) => ({
      ...prev,
      [provider]: !prev[provider],
    }));
  };

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleEnhance = async (prompt: string) => {
    setIsEnhancing(true);
    try {
      const response = await fetch("/api/enhance-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await response.json();
      if (data.enhancedPrompt) {
        return data.enhancedPrompt as string;
      }
    } catch (error) {
      console.error("Error enhancing prompt:", error);
    } finally {
      setIsEnhancing(false);
    }
  };

  const handlePromptSubmit = async (
    prompt: string,
    providers: ProviderKey[],
    aspectRatio: GenerateImageRequest["aspectRatio"]
  ) => {
    const userMessage: Message = {
      id: Math.random().toString(),
      role: "user",
      content: prompt,
    };

    const assistantMessageId = Math.random().toString();
    const assistantMessagePlaceholder: Message = {
      id: assistantMessageId,
      role: "assistant",
      content: "Generating images...",
      isLoading: true,
      images: [],
    };

    setMessages((prev) => [...prev, userMessage, assistantMessagePlaceholder]);

    // Provider to Model map (using performance configs for now, could be dynamic)
    const providerToModel: Record<ProviderKey, string> = {
      replicate: "stability-ai/stable-diffusion-3.5-large",
      openai: "dall-e-3",
      fireworks: "accounts/fireworks/models/flux-1-schnell-fp8",
      google: "imagen-4.0-fast-generate-001",
    };

    // Use our hook to fetch images
    // @ts-ignore
    const generatedImages = await startGeneration(prompt, providers, providerToModel, aspectRatio);

    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === assistantMessageId
          ? {
            ...msg,
            isLoading: false,
            content: `Generated ${generatedImages.length} images for: "${prompt}"`,
            images: generatedImages,
          }
          : msg
      )
    );
  };

  return (
    <div className="flex flex-col h-screen bg-zinc-50 dark:bg-[#0a0a0a]">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-zinc-200 dark:border-zinc-800 bg-white/50 dark:bg-black/50 backdrop-blur-md px-6 py-4 flex items-center justify-between z-10 sticky top-0">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">AI Fiestia Studio</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Chat & Generate Images effortlessly
          </p>
        </div>
      </header>

      {/* Chat History */}
      <ScrollArea className="flex-1 px-4 py-8 custom-scrollbar">
        <div className="max-w-4xl mx-auto space-y-8 pb-10">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center pt-20 text-center text-zinc-500 space-y-4">
              <div className="w-16 h-16 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                ✨
              </div>
              <p className="text-lg font-medium text-zinc-700 dark:text-zinc-300">
                What would you like to create today?
              </p>
              <p className="max-w-md text-sm">
                Type a prompt to generate stunning images using top-tier models like
                DALL-E 3, Stable Diffusion, and Flux.
              </p>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "flex gap-4 p-6 rounded-2xl w-full max-w-3xl",
                  message.role === "user"
                    ? "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 ml-auto shadow-sm"
                    : "bg-transparent mr-auto"
                )}
              >
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1",
                    message.role === "user"
                      ? "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                      : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                  )}
                >
                  {message.role === "user" ? "U" : "✨"}
                </div>
                <div className="flex-1 space-y-4">
                  <div className="prose prose-sm dark:prose-invert">
                    <p className={cn("text-base leading-relaxed", message.role === "user" ? "font-medium" : "text-zinc-600 dark:text-zinc-400")}>
                      {message.content}
                    </p>
                  </div>

                  {message.isLoading && (
                    <div className="flex items-center gap-2 text-sm text-zinc-500">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating images across selected models...
                    </div>
                  )}

                  {message.images && message.images.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                      {message.images.map((img, i) => (
                        <div key={i} className="flex flex-col gap-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <div className="relative aspect-square rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shadow-sm transition-all hover:scale-[1.02] hover:shadow-md cursor-pointer group">
                                {img.image ? (
                                  <>
                                    <img
                                      src={`data:image/png;base64,${img.image}`}
                                      alt={`Generated by ${img.provider}`}
                                      className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                                      <span className="text-white text-sm font-medium bg-black/40 px-3 py-1.5 rounded-full pointer-events-none">
                                        View Full Image
                                      </span>
                                    </div>
                                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10 flex gap-2">
                                      <button
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          setInput(message.content);
                                          // Focus the input by scrolling to bottom where input stays
                                          // The simplest way to focus is to just let the user see it's populated.
                                          // We could add a ref, but scroll to bottom works with our sticky input.
                                          window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
                                        }}
                                        className="bg-black/50 hover:bg-black/70 text-white p-1.5 rounded-md backdrop-blur-md transition-colors"
                                        title="Edit Prompt & Regenerate"
                                      >
                                        <Pencil className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </>
                                ) : (
                                  <div className="absolute inset-0 flex items-center justify-center text-sm text-red-500">
                                    Failed
                                  </div>
                                )}
                              </div>
                            </DialogTrigger>
                            <DialogContent className="max-w-[95vw] sm:max-w-[90vw] md:max-w-[80vw] lg:max-w-[70vw] w-fit p-1 bg-transparent border-none shadow-none flex items-center justify-center h-fit max-h-[95vh] focus-visible:outline-none focus:outline-none">
                              <DialogTitle className="sr-only">Generated Image</DialogTitle>
                              <DialogDescription className="sr-only">Full resolution generated image from {img.provider}</DialogDescription>
                              {img.image && (
                                <img
                                  src={`data:image/png;base64,${img.image}`}
                                  alt={`Generated by ${img.provider}`}
                                  className="w-auto h-auto max-w-[95vw] md:max-w-[80vw] max-h-[85vh] object-contain rounded-lg shadow-2xl"
                                />
                              )}
                            </DialogContent>
                          </Dialog>
                          <div className="px-1 text-xs text-zinc-500 font-medium capitalize flex items-center justify-between">
                            <span>{img.provider}</span>
                            <span className="text-zinc-400 text-[10px]">{img.modelId.split("/").pop()}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {errors && errors.length > 0 && message.isLoading && (
                    <div className="text-sm text-red-500 mt-2 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                      Some images failed to generate. Check console for details.
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="flex-shrink-0 bg-gradient-to-t from-zinc-50 via-zinc-50/80 to-transparent dark:from-[#0a0a0a] dark:via-[#0a0a0a]/80 py-4 pt-10">
        <PromptInput
          input={input}
          onInputChange={setInput}
          aspectRatio={aspectRatio}
          onAspectRatioChange={setAspectRatio}
          onSubmit={handlePromptSubmit}
          isLoading={isLoading}
          suggestions={suggestions}
          enabledProviders={enabledProviders}
          onToggleProvider={handleToggleProvider}
          onEnhance={handleEnhance}
          isEnhancing={isEnhancing}
        />
        <div className="text-center pb-2">
          <p className="text-[11px] text-zinc-400 dark:text-zinc-600 font-medium tracking-wide">
            Powered by Vercel AI SDK • OpenAI • Replicate • Fireworks • Google
          </p>
        </div>
      </div>
    </div>
  );
}
