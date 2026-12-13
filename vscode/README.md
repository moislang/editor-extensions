# Moislang for VS Code and Cursor

Open a `.moi` file to activate the language client. Install a stdio server separately and put `mois-lsp` on PATH or set its executable in User Settings.

```json
{
  "mois.lsp.enabled": true,
  "mois.lsp.serverPath": "/absolute/path/to/mois-lsp",
  "mois.lsp.args": [],
  "mois.trace.server": "off"
}
```

Enter each optional argument as a separate array element. Changes restart the client. To use highlighting and snippets alone, set `mois.lsp.enabled` to false. To retry after installing the server, run **Moislang – Restart Language Server** from the command palette.

Build with `npm ci && npm run compile`. This copies the shared TextMate assets and compiles TypeScript.
