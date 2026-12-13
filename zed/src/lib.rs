use zed_extension_api::{
    self as zed, settings::LspSettings, Command, Extension, LanguageServerId, Worktree,
};

struct MoisExtension;

impl Extension for MoisExtension {
    fn new() -> Self {
        Self
    }

    fn language_server_command(
        &mut self,
        id: &LanguageServerId,
        worktree: &Worktree,
    ) -> zed::Result<Command> {
        let binary = LspSettings::for_worktree(id.as_ref(), worktree)?.binary;
        let mut command = None;
        let mut args = Vec::new();
        let mut env = Vec::new();
        if let Some(config) = binary {
            command = config.path.filter(|s| !s.trim().is_empty());
            args = config.arguments.unwrap_or_default();
            env = config.env.unwrap_or_default().into_iter().collect();
        }
        let command = command
            .or_else(|| worktree.which("mois-lsp"))
            .ok_or_else(|| "Set lsp.mois.binary.path or install mois-lsp on PATH".to_string())?;
        Ok(Command { command, args, env })
    }
}

zed::register_extension!(MoisExtension);
