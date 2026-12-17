import { getPayload } from "payload";
import config from "@/payload.config";

let cached: Awaited<ReturnType<typeof getPayload>> | null = null;

/** Singleton Payload instance for route handlers. */
export async function payloadInstance() {
  if (!cached) cached = await getPayload({ config });
  return cached;
}
