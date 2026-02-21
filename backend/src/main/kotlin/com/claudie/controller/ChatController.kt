package com.claudie.controller

import com.claudie.model.ChatMessageEntity
import com.claudie.model.ChatSession
import com.claudie.repository.ChatMessageRepository
import com.claudie.repository.ChatSessionRepository
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.time.Instant

data class CreateSessionRequest(
    val sessionId: String,
    val title: String,
    val createdAt: String?,
)

data class SaveMessageRequest(
    val role: String,
    val content: String,
    val timestamp: Long,
)

data class MessageResponse(
    val role: String,
    val content: String,
    val timestamp: Long,
)

@RestController
@RequestMapping("/api/chat")
class ChatController(
    private val chatSessionRepository: ChatSessionRepository,
    private val chatMessageRepository: ChatMessageRepository,
) {
    @GetMapping("/sessions")
    fun listSessions(): List<ChatSession> = chatSessionRepository.findAllByOrderByCreatedAtDesc()

    @PostMapping("/sessions")
    fun createSession(
        @RequestBody request: CreateSessionRequest,
    ): ChatSession {
        val session =
            ChatSession(
                sessionId = request.sessionId,
                title = request.title,
                createdAt = request.createdAt?.let { Instant.parse(it) } ?: Instant.now(),
            )
        return chatSessionRepository.save(session)
    }

    @GetMapping("/sessions/{sessionId}/messages")
    fun getMessages(
        @PathVariable sessionId: String,
    ): List<MessageResponse> =
        chatMessageRepository
            .findBySessionIdOrderByTimestampAsc(sessionId)
            .map { MessageResponse(role = it.role, content = it.content, timestamp = it.timestamp) }

    @PostMapping("/sessions/{sessionId}/messages")
    fun saveMessage(
        @PathVariable sessionId: String,
        @RequestBody request: SaveMessageRequest,
    ): MessageResponse {
        val entity =
            ChatMessageEntity(
                sessionId = sessionId,
                role = request.role,
                content = request.content,
                timestamp = request.timestamp,
            )
        val saved = chatMessageRepository.save(entity)
        return MessageResponse(role = saved.role, content = saved.content, timestamp = saved.timestamp)
    }
}
