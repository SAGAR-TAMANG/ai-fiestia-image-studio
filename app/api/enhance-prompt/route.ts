import { NextRequest, NextResponse } from "next/server";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";

export async function POST(req: NextRequest) {
  try {
    const { prompt } = await req.json();

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    const { text } = await generateText({
      model: google("gemini-2.5-flash"),
      system: `You are an expert prompt engineer for AI image generators (like Midjourney, DALL-E, Stable Diffusion).
Your task is to take a short, simple user prompt and enhance it into a highly detailed, descriptive, and visually rich prompt.
Focus on lighting, camera angles, mood, art style, details, and environment.
Respond ONLY with the enhanced prompt text, nothing else, no conversational filler.`,
      prompt: `Enhance this prompt: ${prompt}`,
    });

    return NextResponse.json({ enhancedPrompt: text }, { status: 200 });
  } catch (error) {
    console.error("Error enhancing prompt:", error);
    return NextResponse.json(
      { error: "Failed to enhance prompt" },
      { status: 500 }
    );
  }
}
