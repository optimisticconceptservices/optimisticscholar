import { llmsIndex, textResponse } from "@/lib/knowledge";

export const dynamic = "force-dynamic";

export async function GET() {
  return textResponse(await llmsIndex());
}
