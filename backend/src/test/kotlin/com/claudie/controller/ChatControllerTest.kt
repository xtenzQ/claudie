package com.claudie.controller

import com.claudie.model.ChatMessageEntity
import com.claudie.model.ChatSession
import com.claudie.repository.ChatMessageRepository
import com.claudie.repository.ChatSessionRepository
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
import java.time.Instant

@WebMvcTest(ChatController::class)
class ChatControllerTest {
    @Autowired
    private lateinit var mockMvc: MockMvc

    @MockkBean
    private lateinit var chatSessionRepository: ChatSessionRepository

    @MockkBean
    private lateinit var chatMessageRepository: ChatMessageRepository

    @Test
    fun `GET sessions returns list ordered by creation date desc`() {
        // given
        val sessions =
            listOf(
                ChatSession("sess-2", "Second chat", Instant.parse("2025-01-02T00:00:00Z")),
                ChatSession("sess-1", "First chat", Instant.parse("2025-01-01T00:00:00Z")),
            )
        every { chatSessionRepository.findAllByOrderByCreatedAtDesc() } returns sessions

        // when / then
        mockMvc
            .perform(get("/api/chat/sessions"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$[0].sessionId").value("sess-2"))
            .andExpect(jsonPath("$[0].title").value("Second chat"))
            .andExpect(jsonPath("$[1].sessionId").value("sess-1"))
            .andExpect(jsonPath("$[1].title").value("First chat"))
    }

    @Test
    fun `GET sessions returns empty list when no sessions exist`() {
        // given
        every { chatSessionRepository.findAllByOrderByCreatedAtDesc() } returns emptyList()

        // when / then
        mockMvc
            .perform(get("/api/chat/sessions"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$").isArray)
            .andExpect(jsonPath("$").isEmpty)
    }

    @Test
    fun `POST sessions creates and returns new session`() {
        // given
        every { chatSessionRepository.save(any<ChatSession>()) } answers { firstArg() }

        // when / then
        mockMvc
            .perform(
                post("/api/chat/sessions")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""{"sessionId":"sess-new","title":"New chat"}"""),
            ).andExpect(status().isOk)
            .andExpect(jsonPath("$.sessionId").value("sess-new"))
            .andExpect(jsonPath("$.title").value("New chat"))
    }

    @Test
    fun `POST sessions uses provided createdAt when present`() {
        // given
        every { chatSessionRepository.save(any<ChatSession>()) } answers { firstArg() }

        // when / then
        mockMvc
            .perform(
                post("/api/chat/sessions")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""{"sessionId":"sess-ts","title":"Timed","createdAt":"2025-06-15T12:00:00Z"}"""),
            ).andExpect(status().isOk)
            .andExpect(jsonPath("$.sessionId").value("sess-ts"))
            .andExpect(jsonPath("$.createdAt").value("2025-06-15T12:00:00Z"))
    }

    @Test
    fun `GET messages returns messages ordered by timestamp`() {
        // given
        val messages =
            listOf(
                ChatMessageEntity(id = 1, sessionId = "sess-1", role = "user", content = "Hello", timestamp = 1000L),
                ChatMessageEntity(id = 2, sessionId = "sess-1", role = "assistant", content = "Hi there", timestamp = 2000L),
            )
        every { chatMessageRepository.findBySessionIdOrderByTimestampAsc("sess-1") } returns messages

        // when / then
        mockMvc
            .perform(get("/api/chat/sessions/sess-1/messages"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$[0].role").value("user"))
            .andExpect(jsonPath("$[0].content").value("Hello"))
            .andExpect(jsonPath("$[0].timestamp").value(1000))
            .andExpect(jsonPath("$[1].role").value("assistant"))
            .andExpect(jsonPath("$[1].content").value("Hi there"))
            .andExpect(jsonPath("$[1].timestamp").value(2000))
    }

    @Test
    fun `GET messages returns empty list for session with no messages`() {
        // given
        every { chatMessageRepository.findBySessionIdOrderByTimestampAsc("sess-empty") } returns emptyList()

        // when / then
        mockMvc
            .perform(get("/api/chat/sessions/sess-empty/messages"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$").isArray)
            .andExpect(jsonPath("$").isEmpty)
    }

    @Test
    fun `POST message saves and returns the message`() {
        // given
        every { chatMessageRepository.save(any<ChatMessageEntity>()) } answers { firstArg() }

        // when / then
        mockMvc
            .perform(
                post("/api/chat/sessions/sess-1/messages")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""{"role":"user","content":"Hello","timestamp":1000}"""),
            ).andExpect(status().isOk)
            .andExpect(jsonPath("$.role").value("user"))
            .andExpect(jsonPath("$.content").value("Hello"))
            .andExpect(jsonPath("$.timestamp").value(1000))
    }
}
