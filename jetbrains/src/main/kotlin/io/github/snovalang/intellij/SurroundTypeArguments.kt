package io.github.snovalang.intellij

import com.intellij.codeInsight.editorActions.TypedHandlerDelegate
import com.intellij.openapi.editor.Editor
import com.intellij.openapi.project.Project
import com.intellij.psi.PsiFile

class SurroundTypeArguments : TypedHandlerDelegate() {
    override fun beforeSelectionRemoved(c: Char, project: Project, editor: Editor, file: PsiFile): Result {
        if (c != '<' || file.virtualFile?.extension != "moi") return Result.CONTINUE
        val caret = editor.caretModel.currentCaret
        val text = caret.selectedText ?: return Result.CONTINUE
        val start = caret.selectionStart
        editor.document.replaceString(start, caret.selectionEnd, "<$text>")
        caret.moveToOffset(start + text.length + 1)
        caret.setSelection(start + 1, start + text.length + 1)
        return Result.STOP
    }
}
