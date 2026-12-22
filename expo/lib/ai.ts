// Reading a training sheet with the model on the phone. Featness has no server and calls no online AI service.
import type { LocalModel } from "./engine/models";
import { parseScan, SCAN_PROMPT, type ScanItem } from "./engine/scan";
import { ask } from "./llm";
import { secureDelete } from "./secure";

/** A key for an online provider, saved by an earlier version: no longer used, so it is erased. */
export const forgetOnlineKey = () => secureDelete("featness.ai.key");

/** True when the model loads and answers a one-word request. */
export async function testModel(model: LocalModel): Promise<boolean> {
  try {
    return (await ask(model, "Answer with the single word: ok")).trim().length > 0;
  } catch {
    return false;
  }
}

/** The exercises read on the photo. Throws when the model cannot be loaded or gives up. */
export async function scanSheet(model: LocalModel, imageUri: string): Promise<ScanItem[]> {
  return parseScan(await ask(model, SCAN_PROMPT, imageUri));
}
