package io.github.snovalang.intellij

import com.intellij.testFramework.fixtures.BasePlatformTestCase

class SurroundTypeArgumentsTest : BasePlatformTestCase() {
    fun testWrapSelection() {
        myFixture.configureByText("User.moi", "cars: Map<selection>string, List<Car></selection>")
        myFixture.type('<')
        assertEquals("cars: Map<string, List<Car>>", myFixture.editor.document.text)
        assertEquals("string, List<Car>", myFixture.editor.selectionModel.selectedText)
    }

    fun testContinueMoidoc() {
        myFixture.configureByText("User.moi", "    ///@returns Car<caret>")
        myFixture.type('\n')
        myFixture.checkResult("    ///@returns Car\n    /// <caret>")
    }

    fun testComparison() {
        myFixture.configureByText("User.moi", "x <caret> y")
        myFixture.type('<')
        assertEquals("x < y", myFixture.editor.document.text)
    }
}
