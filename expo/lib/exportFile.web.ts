/** Dans le navigateur : le fichier est téléchargé. */
export async function saveAndShare(name: string, content: string, mimeType: string): Promise<"partage" | "enregistre"> {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
  return "enregistre";
}
