export interface Suggestion {
  text: string;
  prompt: string;
}

const artStyles = ["anime", "cyberpunk", "cinematic", "watercolor", "3d render", "oil painting"];

const basePrompts: { text: string; prompt: string }[] = [
  { text: "Business Look", prompt: "A professional linkedin headshot portrait, high quality, studio lighting" },
  { text: "Virtual Try-on", prompt: "A person testing a new stylish red jacket, fashion photography" },
  { text: "Room Decor", prompt: "Modern minimalist living room interior design, natural sunlight" },
  { text: "Change Hairstyle", prompt: "A highly detailed portrait of a person with a trendy short bob haircut" },
  { text: "Neon City", prompt: "A futuristic cyberpunk city at night with neon lights and flying cars" },
  { text: "Space Explorer", prompt: "An astronaut exploring a colorful alien planet with strange vegetation" }
];

function shuffle<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function getRandomSuggestions(count: number = 4): Suggestion[] {
  const shuffledPrompts = shuffle(basePrompts);
  const shuffledStyles = shuffle(artStyles);

  return shuffledPrompts.slice(0, count).map((item, index) => ({
    text: item.text,
    prompt: `${item.prompt}, ${shuffledStyles[index % shuffledStyles.length]} style`,
  }));
}
