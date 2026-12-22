// A photo from the camera or the gallery, as a file on the phone for the model to read.
import { requireOptionalNativeModule } from "expo";
import type * as ImagePickerModule from "expo-image-picker";
import { Platform } from "react-native";

const ImagePicker: typeof ImagePickerModule | null = Platform.OS === "web" || requireOptionalNativeModule("ExponentImagePicker") ? require("expo-image-picker") : null;

export const pickerAvailable = ImagePicker !== null;

export interface Picked {
  uri: string;
}

/** Null when the user backs out; "denied" when camera access is refused. */
export async function pickPhoto(source: "camera" | "library"): Promise<Picked | "denied" | null> {
  if (!ImagePicker) return null;
  const options = { mediaTypes: ["images"], quality: 0.8 } satisfies ImagePickerModule.ImagePickerOptions;
  if (source === "camera" && Platform.OS !== "web") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return "denied";
  }
  const result = source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? null : result.assets[0];
  return asset ? { uri: asset.uri } : null;
}
