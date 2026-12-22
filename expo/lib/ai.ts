// Calls to the AI provider the user chose. Featness has no server: the phone talks to the provider directly, with the user's key.
import { buildRequest, parseScan, type Provider, readReply, SCAN_PROMPT, type ScanItem } from "./engine/scan";
import { secureDelete, secureGet, secureSet } from "./secure";

const KEY = "featness.ai.key";

export const getAiKey = () => secureGet(KEY);
export const saveAiKey = (key: string) => secureSet(KEY, key.trim());
export const removeAiKey = () => secureDelete(KEY);

async function ask(provider: Provider, prompt: string, image?: { base64: string; mime: string }): Promise<string> {
  const key = (await getAiKey()) ?? "";
  const request = buildRequest(provider, key, prompt, image);
  const response = await fetch(request.url, { method: "POST", headers: request.headers, body: request.body });
  if (!response.ok) throw new Error(`provider ${response.status}`);
  return readReply(provider.kind, await response.json());
}

/** True when the provider answers a one-word request with this address, model and key. */
export async function testProvider(provider: Provider): Promise<boolean> {
  try {
    return (await ask(provider, "Answer with the single word: ok")).trim().length > 0;
  } catch {
    return false;
  }
}

/** The exercises read on the photo. Throws when the provider cannot be reached or refuses. */
export async function scanSheet(provider: Provider, image: { base64: string; mime: string }): Promise<ScanItem[]> {
  return parseScan(await ask(provider, SCAN_PROMPT, image));
}
