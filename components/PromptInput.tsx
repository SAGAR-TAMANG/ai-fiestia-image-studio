import { useState, useRef, useEffect } from "react";
import { ArrowUp, Wand2 } from "lucide-react";
import { Suggestion } from "@/lib/suggestions";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { ProviderKey } from "@/lib/provider-config";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import { GenerateImageRequest } from "@/lib/api-types";

interface PromptInputProps {
  input: string;
  onInputChange: (val: string) => void;
  aspectRatio: GenerateImageRequest["aspectRatio"];
  onAspectRatioChange: (val: GenerateImageRequest["aspectRatio"]) => void;
  onSubmit: (
    prompt: string,
    providers: ProviderKey[],
    aspectRatio: GenerateImageRequest["aspectRatio"]
  ) => void;
  isLoading?: boolean;
  suggestions: Suggestion[];
  enabledProviders: Record<ProviderKey, boolean>;
  onToggleProvider: (provider: ProviderKey) => void;
  onEnhance: (prompt: string) => Promise<string | void> | void;
  isEnhancing?: boolean;
}

export function PromptInput({
  input,
  onInputChange,
  aspectRatio,
  onAspectRatioChange,
  suggestions,
  isLoading,
  onSubmit,
  enabledProviders,
  onToggleProvider,
  onEnhance,
  isEnhancing,
}: PromptInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + "px";
    }
  }, [input]);

  const handleSuggestionSelect = (prompt: string) => {
    onInputChange(prompt);
  };

  const activeProviders = (Object.keys(enabledProviders) as ProviderKey[]).filter(
    (p) => enabledProviders[p]
  );

  const handleSubmit = () => {
    if (!isLoading && input.trim() && activeProviders.length > 0) {
      onSubmit(input, activeProviders, aspectRatio);
      onInputChange("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto mb-6 px-4">
      <div className="flex flex-wrap gap-2 mb-3">
        {suggestions.map((suggestion, index) => (
          <button
            key={index}
            onClick={() => handleSuggestionSelect(suggestion.prompt)}
            className="px-3 py-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800/50 text-xs sm:text-sm font-medium hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors border border-zinc-200 dark:border-zinc-700"
          >
            {suggestion.text}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm focus-within:ring-2 focus-within:ring-zinc-500 rounded-2xl p-3 transition-shadow duration-200">
        <Textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe the image you want to generate..."
          rows={1}
          className="min-h-[44px] text-base bg-transparent border-none p-0 resize-none focus-visible:ring-0 focus-visible:ring-offset-0 mb-2 overflow-hidden"
        />

        <div className="flex items-center justify-between gap-2 border-t border-zinc-100 dark:border-zinc-800 pt-3">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Model Providers Selection */}
            <div className="flex rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 p-0.5">
              <Toggle
                pressed={enabledProviders.replicate}
                onPressedChange={() => onToggleProvider("replicate")}
                className={cn("h-7 px-2 text-xs", enabledProviders.replicate && "bg-white dark:bg-zinc-900 shadow-sm")}
                aria-label="Toggle Replicate"
              >
                Replicate
              </Toggle>
              <Toggle
                pressed={enabledProviders.openai}
                onPressedChange={() => onToggleProvider("openai")}
                className={cn("h-7 px-2 text-xs", enabledProviders.openai && "bg-white dark:bg-zinc-900 shadow-sm")}
                aria-label="Toggle OpenAI"
              >
                OpenAI
              </Toggle>
              <Toggle
                pressed={enabledProviders.fireworks}
                onPressedChange={() => onToggleProvider("fireworks")}
                className={cn("h-7 px-2 text-xs", enabledProviders.fireworks && "bg-white dark:bg-zinc-900 shadow-sm")}
                aria-label="Toggle Fireworks"
              >
                Fireworks
              </Toggle>
              <Toggle
                pressed={enabledProviders.google}
                onPressedChange={() => onToggleProvider("google")}
                className={cn("h-7 px-2 text-xs", enabledProviders.google && "bg-white dark:bg-zinc-900 shadow-sm")}
                aria-label="Toggle Gemini"
              >
                Gemini
              </Toggle>
            </div>

            {/* Orientation Selection */}
            <Select
              value={aspectRatio}
              onValueChange={(val: string) => onAspectRatioChange(val as GenerateImageRequest["aspectRatio"])}
            >
              <SelectTrigger className="h-8 w-[110px] text-xs border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50">
                <SelectValue placeholder="Format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Default Size</SelectItem>
                <SelectItem value="1:1">Square (1:1)</SelectItem>
                <SelectItem value="16:9">Landscape</SelectItem>
                <SelectItem value="9:16">Portrait</SelectItem>
              </SelectContent>
            </Select>

            {/* Enhance Button */}
            <button
              onClick={async () => {
                if (!input.trim()) return;
                const enhanced = await onEnhance(input);
                if (typeof enhanced === "string") {
                  onInputChange(enhanced);
                }
              }}
              disabled={isEnhancing || !input.trim()}
              className="px-3 h-8 flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              title="Enhance prompt"
            >
              <Wand2 className={cn("w-3.5 h-3.5", isEnhancing && "animate-pulse")} />
              <span className="hidden sm:inline">Enhance</span>
            </button>
          </div>

          <button
            onClick={handleSubmit}
            disabled={isLoading || !input.trim() || activeProviders.length === 0}
            className="h-9 p-0 px-4 shrink-0 rounded-xl bg-black dark:bg-white text-white dark:text-black flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm"
          >
            {isLoading ? (
              <>
                <Spinner className="w-4 h-4 text-white dark:text-black" />
                <span className="hidden sm:inline">Generating...</span>
              </>
            ) : (
              <>
                <ArrowUp className="w-4 h-4" />
                <span className="hidden sm:inline">Generate</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
