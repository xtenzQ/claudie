package com.claudie.service

import com.claudie.model.QuestionStatus
import com.fasterxml.jackson.databind.ObjectMapper
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows

class QuestionServiceTest {
    private lateinit var questionService: QuestionService
    private val objectMapper = ObjectMapper()

    @BeforeEach
    fun setUp() {
        questionService = QuestionService()
    }

    @Test
    fun `createQuestion stores question with pending status`() {
        // given
        val questionsJson = objectMapper.readTree("""["What is your name?"]""")

        // when
        val result = questionService.createQuestion(questionsJson)

        // then
        assertNotNull(result.id)
        assertEquals(QuestionStatus.PENDING, result.status)
        assertEquals(questionsJson, result.questions)
        assertNull(result.answers)
    }

    @Test
    fun `createQuestion invokes callback when set`() {
        // given
        val questionsJson = objectMapper.readTree("""["Question 1"]""")
        val callback = mockk<(com.claudie.model.Question) -> Unit>(relaxed = true)
        questionService.onQuestionCreated = callback

        // when
        val result = questionService.createQuestion(questionsJson)

        // then
        verify(exactly = 1) { callback(result) }
    }

    @Test
    fun `createQuestion does not fail when callback is null`() {
        // given
        val questionsJson = objectMapper.readTree("""["Question"]""")
        questionService.onQuestionCreated = null

        // when
        val result = questionService.createQuestion(questionsJson)

        // then
        assertNotNull(result.id)
    }

    @Test
    fun `getQuestion returns stored question`() {
        // given
        val questionsJson = objectMapper.readTree("""["Test?"]""")
        val created = questionService.createQuestion(questionsJson)

        // when
        val result = questionService.getQuestion(created.id)

        // then
        assertNotNull(result)
        assertEquals(created.id, result!!.id)
        assertEquals(QuestionStatus.PENDING, result.status)
    }

    @Test
    fun `getQuestion returns null for unknown id`() {
        // when
        val result = questionService.getQuestion("unknown-id")

        // then
        assertNull(result)
    }

    @Test
    fun `answerQuestion updates status to answered with answers`() {
        // given
        val questionsJson = objectMapper.readTree("""["What?"]""")
        val created = questionService.createQuestion(questionsJson)
        val answersJson = objectMapper.readTree("""["42"]""")

        // when
        val result = questionService.answerQuestion(created.id, answersJson)

        // then
        assertEquals(QuestionStatus.ANSWERED, result.status)
        assertEquals(answersJson, result.answers)
    }

    @Test
    fun `answerQuestion throws for unknown id`() {
        // given
        val answersJson = objectMapper.readTree("""["answer"]""")

        // when / then
        assertThrows<IllegalArgumentException> {
            questionService.answerQuestion("unknown-id", answersJson)
        }
    }

    @Test
    fun `answerQuestion persists updated question`() {
        // given
        val questionsJson = objectMapper.readTree("""["Q?"]""")
        val created = questionService.createQuestion(questionsJson)
        val answersJson = objectMapper.readTree("""["A"]""")

        // when
        questionService.answerQuestion(created.id, answersJson)

        // then
        val fetched = questionService.getQuestion(created.id)
        assertEquals(QuestionStatus.ANSWERED, fetched!!.status)
        assertEquals(answersJson, fetched.answers)
    }

    @Test
    fun `declineQuestion updates status to declined`() {
        // given
        val questionsJson = objectMapper.readTree("""["Ask me"]""")
        val created = questionService.createQuestion(questionsJson)

        // when
        val result = questionService.declineQuestion(created.id)

        // then
        assertEquals(QuestionStatus.DECLINED, result.status)
        assertNull(result.answers)
    }

    @Test
    fun `declineQuestion throws for unknown id`() {
        // when / then
        assertThrows<IllegalArgumentException> {
            questionService.declineQuestion("unknown-id")
        }
    }

    @Test
    fun `declineQuestion persists updated question`() {
        // given
        val questionsJson = objectMapper.readTree("""["Q"]""")
        val created = questionService.createQuestion(questionsJson)

        // when
        questionService.declineQuestion(created.id)

        // then
        val fetched = questionService.getQuestion(created.id)
        assertEquals(QuestionStatus.DECLINED, fetched!!.status)
    }
}
