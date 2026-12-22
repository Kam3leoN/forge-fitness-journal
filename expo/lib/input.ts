import { Platform, type TextStyle } from "react-native";

/**
 * What a text input needs to sit inside one of the app's own fields: it shrinks with its cell, and in a browser
 * it drops the focus box the browser draws, since the field around it shows the focus itself.
 */
export const bareInput: TextStyle = Platform.OS === "web" ? ({ minWidth: 0, outlineStyle: "none" } as unknown as TextStyle) : { minWidth: 0 };
