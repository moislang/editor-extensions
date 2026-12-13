export const MANIFEST_FILENAMES = ["mod.sns", "snova.sns", "snova.mod", "snova.toml", "Snovalang.toml"];
export const SOURCE_LANGUAGE_ID = "moislang";

export function documentSelector() {
  return [{ scheme: "file", language: SOURCE_LANGUAGE_ID, pattern: "**/*.moi" }];
}

export function serverLaunch(path = "mois-lsp", args: string[] = []) {
  if (!Array.isArray(args) || args.some(arg => typeof arg !== "string")) {
    throw new Error("mois.lsp.args must contain strings");
  }
  return { command: path.trim() || "mois-lsp", args: [...args] };
}
