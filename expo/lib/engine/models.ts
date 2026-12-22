// The language models that can run on the phone itself (LiteRT-LM bundles), as Trainable offers them.

export interface LocalModel {
  id: string;
  name: string;
  url: string;
  sizeBytes: number;
  /** Phone memory the model needs to load, in GB. */
  ramGb: number;
  /** Reads photos, which the sheet scanner needs. */
  vision: boolean;
}

export const MODELS: LocalModel[] = [
  {
    id: "e2b",
    name: "Gemma 4 E2B",
    url: "https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm/resolve/main/gemma-4-E2B-it.litertlm",
    sizeBytes: 2_588_147_712,
    ramGb: 6,
    vision: true,
  },
  {
    id: "e4b",
    name: "Gemma 4 E4B",
    url: "https://huggingface.co/litert-community/gemma-4-E4B-it-litert-lm/resolve/main/gemma-4-E4B-it.litertlm",
    sizeBytes: 3_659_530_240,
    ramGb: 8,
    vision: true,
  },
];

export const CUSTOM_MODEL = "custom";

/** A model file the app can load: an https address ending in .litertlm. */
export function isModelUrl(url: string): boolean {
  return /^https:\/\/[^\s/]+\/\S+\.litertlm(\?\S*)?$/i.test(url.trim());
}

/** The model in use: one from the list, or the user's own address. Null when the address is not usable. */
export function chosenModel(id: string, customUrl: string): LocalModel | null {
  if (id === CUSTOM_MODEL) {
    const url = customUrl.trim();
    if (!isModelUrl(url)) return null;
    const file = decodeURIComponent(url.split("?")[0].split("/").pop() ?? "").replace(/\.litertlm$/i, "");
    return { id: CUSTOM_MODEL, name: file || "Custom", url, sizeBytes: 0, ramGb: 0, vision: true };
  }
  return MODELS.find((m) => m.id === id) ?? MODELS[0];
}

export const gigabytes = (bytes: number) => Math.round((bytes / 1024 ** 3) * 10) / 10;

/** True when the phone has the memory the model asks for; unknown memory (0) does not block. */
export function fitsMemory(model: LocalModel, deviceRamGb: number): boolean {
  // Android reports a little less than the physical memory: a "6 GB" phone shows about 5.3.
  return deviceRamGb <= 0 || model.ramGb <= 0 || deviceRamGb >= model.ramGb - 1;
}
