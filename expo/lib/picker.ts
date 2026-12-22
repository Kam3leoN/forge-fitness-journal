// A photo from the camera or the gallery, as base64 for the AI provider.
import { requireOptionalNativeModule } from "expo";
import type * as ImagePickerModule from "expo-image-picker";
import { Platform } from "react-native";

const ImagePicker: typeof ImagePickerModule | null = Platform.OS === "web" || requireOptionalNativeModule("ExponentImagePicker") ? require("expo-image-picker") : null;

export const pickerAvailable = ImagePicker !== null;

export interface Picked {
  uri: string;
  base64: string;
  mime: string;
}

/** Null when the user backs out; "denied" when camera access is refused. */
export async function pickPhoto(source: "camera" | "library"): Promise<Picked | "denied" | null> {
  if (!ImagePicker) return null;
  const options = { mediaTypes: ["images"], base64: true, quality: 0.6 } satisfies ImagePickerModule.ImagePickerOptions;
  if (source === "camera" && Platform.OS !== "web") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return "denied";
  }
  const result = source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? null : result.assets[0];
  if (!asset?.base64) return null;
  return { uri: asset.uri, base64: asset.base64, mime: asset.mimeType ?? "image/jpeg" };
}
