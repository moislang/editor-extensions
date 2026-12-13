import { cpSync } from "node:fs";
for (const asset of ["language-configuration.json", "syntaxes", "snippets"]) {
  cpSync(new URL(`../textmate/${asset}`, import.meta.url),
    new URL(`../vscode/generated/${asset}`, import.meta.url), { recursive: true });
}
