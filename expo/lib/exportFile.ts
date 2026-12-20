import { requireOptionalNativeModule } from "expo";
import { File, Paths } from "expo-file-system";

/** Écrit le fichier dans les documents de l'application, puis ouvre le partage du téléphone. */
export async function saveAndShare(name: string, content: string, mimeType: string): Promise<"partage" | "enregistre"> {
  const file = new File(Paths.document, name);
  if (file.exists) file.delete();
  file.create();
  file.write(content);
  if (!requireOptionalNativeModule("ExpoSharing")) return "enregistre";
  const Sharing = require("expo-sharing") as typeof import("expo-sharing");
  if (!(await Sharing.isAvailableAsync())) return "enregistre";
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name });
  return "partage";
}
