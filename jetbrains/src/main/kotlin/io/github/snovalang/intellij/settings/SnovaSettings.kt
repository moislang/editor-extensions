package io.github.snovalang.intellij.settings

import com.intellij.openapi.components.BaseState
import com.intellij.openapi.components.Service
import com.intellij.openapi.components.SimplePersistentStateComponent
import com.intellij.openapi.components.State
import com.intellij.openapi.components.Storage
import com.intellij.openapi.components.service

/** IDE-wide settings, matching the VS Code `snova.*` configuration keys. */
@Service(Service.Level.APP)
@State(name = "SnovalangSettings", storages = [Storage("snovalang.xml")])
class SnovaSettings : SimplePersistentStateComponent<SnovaSettings.State>(State()) {
    class State : BaseState() {
        var serverPath by string("")
        var serverArgs by string("")
        var serverEnabled by property(true)
        var compilerPath by string("snl")
    }

    var serverPath: String
        get() = state.serverPath.orEmpty().trim()
        set(value) { state.serverPath = value.trim() }

    var compilerPath: String
        get() = state.compilerPath.orEmpty().trim().ifEmpty { "snl" }
        set(value) { state.compilerPath = value.trim() }

    var serverArgs: String
        get() = state.serverArgs.orEmpty()
        set(value) { state.serverArgs = value }

    var serverEnabled: Boolean
        get() = state.serverEnabled
        set(value) { state.serverEnabled = value }

    companion object {
        fun getInstance(): SnovaSettings = service()
    }
}
