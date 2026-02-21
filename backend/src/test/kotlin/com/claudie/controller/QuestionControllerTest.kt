package com.claudie.controller

import com.claudie.model.Question
import com.claudie.model.QuestionStatus
import com.claudie.service.QuestionService
import com.fasterxml.jackson.databind.ObjectMapper
import com.ninjasquad.springmockk.MockkBean
import io.mockk.every
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status

@WebMvcTest(QuestionController::class)
class QuestionControllerTest {
    @Autowired
    private lateinit var mockMvc: MockMvc

    @MockkBean
    private lateinit var questionService: QuestionService

    private val objectMapper = ObjectMapper()

    @Test
    fun `POST creates question and returns question id`() {
        // given
        val questionsJson = objectMapper.readTree("""["What is your name?"]""")
        val question = Question(id = "q-123", questions = questionsJson, status = QuestionStatus.PENDING)
        every { questionService.createQuestion(any()) } returns question

        // when / then
        mockMvc
            .perform(
                post("/api/questions")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""{"questions":["What is your name?"]}"""),
            ).andExpect(status().isOk)
            .andExpect(jsonPath("$.questionId").value("q-123"))
    }

    @Test
    fun `GET question by id returns question`() {
        // given
        val questionsJson = objectMapper.readTree("""["Test?"]""")
        val question = Question(id = "q-456", questions = questionsJson, status = QuestionStatus.PENDING)
        every { questionService.getQuestion("q-456") } returns question

        // when / then
        mockMvc
            .perform(get("/api/questions/q-456"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.id").value("q-456"))
            .andExpect(jsonPath("$.status").value("PENDING"))
    }

    @Test
    fun `GET question returns 404 when not found`() {
        // given
        every { questionService.getQuestion("unknown") } returns null

        // when / then
        mockMvc
            .perform(get("/api/questions/unknown"))
            .andExpect(status().isNotFound)
    }

    @Test
    fun `POST answer updates question with answers`() {
        // given
        val questionsJson = objectMapper.readTree("""["Q?"]""")
        val answersJson = objectMapper.readTree("""["A"]""")
        val answered =
            Question(id = "q-789", questions = questionsJson, status = QuestionStatus.ANSWERED, answers = answersJson)
        every { questionService.answerQuestion("q-789", any()) } returns answered

        // when / then
        mockMvc
            .perform(
                post("/api/questions/q-789/answer")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""{"answers":["A"]}"""),
            ).andExpect(status().isOk)
            .andExpect(jsonPath("$.status").value("ANSWERED"))
            .andExpect(jsonPath("$.answers[0]").value("A"))
    }

    @Test
    fun `POST answer returns 400 when question not found`() {
        // given
        every {
            questionService.answerQuestion("unknown", any())
        } throws IllegalArgumentException("Question not found: unknown")

        // when / then
        mockMvc
            .perform(
                post("/api/questions/unknown/answer")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""{"answers":["A"]}"""),
            ).andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.error").value("Question not found: unknown"))
    }

    @Test
    fun `POST decline updates question status to declined`() {
        // given
        val questionsJson = objectMapper.readTree("""["Q?"]""")
        val declined = Question(id = "q-100", questions = questionsJson, status = QuestionStatus.DECLINED)
        every { questionService.declineQuestion("q-100") } returns declined

        // when / then
        mockMvc
            .perform(post("/api/questions/q-100/decline"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.status").value("DECLINED"))
    }

    @Test
    fun `POST decline returns 400 when question not found`() {
        // given
        every {
            questionService.declineQuestion("unknown")
        } throws IllegalArgumentException("Question not found: unknown")

        // when / then
        mockMvc
            .perform(post("/api/questions/unknown/decline"))
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.error").value("Question not found: unknown"))
    }
}
