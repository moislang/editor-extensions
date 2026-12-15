package io.github.snovalang.intellij

import com.intellij.codeInsight.editorActions.enter.EnterHandlerDelegate
import com.intellij.openapi.actionSystem.DataContext
import com.intellij.openapi.editor.Editor
import com.intellij.openapi.editor.actionSystem.EditorActionHandler
import com.intellij.openapi.util.Ref
import com.intellij.psi.PsiFile

class MoidocEnterHandler : EnterHandlerDelegate {
    override fun preprocessEnter(
        file: PsiFile, editor: Editor, caretOffset: Ref<Int>, caretAdvance: Ref<Int>,
        dataContext: DataContext, originalHandler: EditorActionHandler?,
    ): EnterHandlerDelegate.Result {
        if (file.virtualFile?.extension != "moi") return EnterHandlerDelegate.Result.Continue
        val document = editor.document
        val at = caretOffset.get()
        val start = document.getLineStartOffset(document.getLineNumber(at))
        val line = document.charsSequence.subSequence(start, at)
        val indent = line.takeWhile { it == ' ' || it == '\t' }
        if (!line.startsWith("///", indent.length)) return EnterHandlerDelegate.Result.Continue
        val continuation = "\n$indent/// "
        document.insertString(at, continuation)
        editor.caretModel.moveToOffset(at + continuation.length)
        return EnterHandlerDelegate.Result.Stop
    }
}
