# Moislang for Zed

Open a `.moi` file with `mois-lsp` available on the worktree PATH. To override the command, use the following in Zed settings.

```json
{
  "lsp": {
    "mois": {
      "binary": {
        "path": "/absolute/path/to/mois-lsp",
        "arguments": []
      }
    }
  }
}
```

Use `"languages": { "Moislang": { "language_servers": [] } }` for syntax support alone. Run `cargo build --release --locked` to compile the client for wasm32-wasip2.
