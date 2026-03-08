import { ChatInterface } from "@/components/ChatInterface";
import { getRandomSuggestions } from "@/lib/suggestions";

export const dynamic = "force-dynamic";

export default function Page() {
  return <ChatInterface suggestions={getRandomSuggestions()} />;
}
