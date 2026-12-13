# Moislang editor extensions

VS Code and Cursor, JetBrains and Zed each start a separately installed language server over stdio for `.moi` files. The language ID is `moislang`. The default executable is `mois-lsp` on PATH, with no arguments. An absolute path is useful when a GUI editor has a different PATH from the terminal.

Each client accepts an alternative stdio executable and arguments. The server advertises features during LSP initialization. Installing, building or publishing an editor package does not install, build or update the server or compiler. Syntax support remains available without either executable.

## Configuration

- [VS Code and Cursor](vscode/README.md) use user settings under `mois.lsp`.
- [JetBrains](jetbrains/README.md) uses the application settings page under Languages & Frameworks.
- [Zed](zed/README.md) uses the standard `lsp.mois.binary` settings.

Published package identifiers and archive names retain the Snovalang names for upgrade compatibility. The legacy `snl` task commands run only when explicitly invoked. They are separate from the language client.

## Build and test

Build each package independently from this repository.

```sh
./scripts/package-vscode.sh
./scripts/package-jetbrains.sh
./scripts/package-zed.sh
```

The VS Code and JetBrains builds read shared syntax data from `textmate/`. Zed uses its own Tree-sitter grammars. To test the VS Code launch contract, run `npm ci && npm test` in `vscode/`. The test uses a fixture process by default. Set `LSP_TEST_COMMAND` to a compatible external executable for an integration test.
