# Moislang for JetBrains IDEs

Requires an IDE with the built-in LSP API and TextMate support, version 2025.2 or newer.

Open **Settings → Languages & Frameworks → Snovalang → Language Server**. Leave the executable empty to resolve `mois-lsp` on PATH or enter an absolute path. Enter optional arguments in the separate field, quoting values containing spaces. Apply the settings and open a `.moi` file. Disable the language server checkbox for syntax support alone.

Build from this directory with `./gradlew buildPlugin`. The package includes the shared TextMate assets. Install the language server independently.
