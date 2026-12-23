import { handleDiscordInteraction } from "@/lib/discord-tobias";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return handleDiscordInteraction(req);
}
