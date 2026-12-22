// The language model that runs on the phone itself (LiteRT-LM, as in Trainable): nothing is sent anywhere.
import { TurboModuleRegistry } from "react-native";
import type * as LiteRTModule from "react-native-litert-lm";

import { fitsMemory, type LocalModel } from "./engine/models";

function load(): typeof LiteRTModule | null {
  try {
    if (!TurboModuleRegistry?.get("NitroModules")) return null;
    return require("react-native-nitro-modules").NitroModules.hasHybridObject("LiteRTLM") ? require("react-native-litert-lm") : null;
  } catch {
    return null;
  }
}

/** Null in Quick view and in an installed app built before the model engine was added. */
export const LiteRT: typeof LiteRTModule | null = load();
export const llmAvailable = LiteRT !== null;

/** The phone's memory in GB; 0 when unknown. */
export function deviceRamGb(): number {
  try {
    const bytes = LiteRT?.getDeviceInfo().totalMemoryBytes ?? 0;
    return Math.round((bytes / 1024 ** 3) * 10) / 10;
  } catch {
    return 0;
  }
}

export const modelFits = (model: LocalModel) => fitsMemory(model, deviceRamGb());

export function isDownloaded(model: LocalModel): boolean {
  try {
    return LiteRT?.ModelRegistry.isCached(model.url) ?? false;
  } catch {
    return false;
  }
}

/** Fetches the model file once; `onProgress` runs from 0 to 1. An interrupted download continues where it stopped. */
export async function downloadModel(model: LocalModel, onProgress: (progress: number) => void): Promise<void> {
  if (!LiteRT) throw new Error("model engine missing");
  await LiteRT.ModelRegistry.resolveModel(model.url, { onProgress });
}

export function deleteModel(model: LocalModel) {
  try {
    LiteRT?.ModelRegistry.deleteFile(model.url);
  } catch {
    // Already gone.
  }
}

// One model in memory at a time: two would not fit on a phone.
let busy: Promise<unknown> = Promise.resolve();

/** Loads the model, asks once, and frees the memory again. */
export function ask(model: LocalModel, prompt: string, imagePath?: string): Promise<string> {
  const run = async () => {
    if (!LiteRT) throw new Error("model engine missing");
    const llm = LiteRT.createLLM();
    try {
      await llm.loadModel(model.url, { multimodal: Boolean(imagePath), temperature: 0.1, topK: 1, maxOutputTokens: 2000 });
      const parts: LiteRTModule.MultimodalPart[] = [];
      if (imagePath) parts.push({ type: "image", path: imagePath.replace(/^file:\/\//, "") });
      parts.push({ type: "text", text: prompt });
      return await llm.execute(parts);
    } finally {
      await llm.unload().catch(() => undefined);
    }
  };
  const next = busy.then(run, run);
  busy = next.catch(() => undefined);
  return next;
}
