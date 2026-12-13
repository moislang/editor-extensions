package io.github.snovalang.intellij.settings

import com.intellij.openapi.options.BoundConfigurable
import com.intellij.openapi.project.ProjectManager
import com.intellij.openapi.ui.DialogPanel
import com.intellij.ui.dsl.builder.AlignX
import com.intellij.ui.dsl.builder.bindSelected
import com.intellij.ui.dsl.builder.bindText
import com.intellij.ui.dsl.builder.panel
import io.github.snovalang.intellij.lsp.SnovaLsp

class SnovaConfigurable : BoundConfigurable("Snovalang") {
    private val settings = SnovaSettings.getInstance()

    override fun createPanel(): DialogPanel = panel {
        group("Language Server") {
            row { checkBox("Enable Moislang language server").bindSelected(settings::serverEnabled) }
            row("Executable:") {
                textField().bindText(settings::serverPath).align(AlignX.FILL)
                    .comment("Leave empty for mois-lsp on PATH or provide an absolute path.")
            }
            row("Arguments:") {
                textField().bindText(settings::serverArgs).align(AlignX.FILL)
                    .comment("Optional. Quote arguments containing spaces.")
            }
        }
        group("Toolchain") {
            row("snl path:") {
                textField()
                    .bindText(settings::compilerPath)
                    .align(AlignX.FILL)
                    .comment("Used by the Run, Check, Tidy and Get actions.")
            }
        }
    }

    override fun apply() {
        super.apply()
        // A new server path or argument list only takes effect in a new process.
        ProjectManager.getInstance().openProjects.forEach(SnovaLsp::restart)
    }
}
