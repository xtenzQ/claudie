package com.claudie.websocket

import com.claudie.model.Question
import com.claudie.model.WebSocketMessage
import com.claudie.service.ClaudeProcessService
import com.claudie.service.QuestionService
import com.fasterxml.jackson.databind.ObjectMapper
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Component
import org.springframework.web.socket.CloseStatus
import org.springframework.web.socket.TextMessage
import org.springframework.web.socket.WebSocketSession
import org.springframework.web.socket.handler.TextWebSocketHandler
import java.util.concurrent.ConcurrentHashMap

@Component
class ClaudeWebSocketHandler(
    private val claudeProcessService: ClaudeProcessService,
    private val questionService: QuestionService,
    private val objectMapper: ObjectMapper,
) : TextWebSocketHandler() {
    private val log = LoggerFactory.getLogger(ClaudeWebSocketHandler::class.java)
    private val sessions = ConcurrentHashMap<String, WebSocketSession>()

    init {
        questionService.onQuestionCreated = ::broadcastQuestionEvent
    }

    override fun afterConnectionEstablished(session: WebSocketSession) {
        sessions[session.id] = session
        log.info("WebSocket connected: {}", session.id)
    }

    override fun handleTextMessage(
        session: WebSocketSession,
        message: TextMessage,
    ) {
        val payload = objectMapper.readTree(message.payload)
        when (val action = payload.get("action")?.asText()) {
            "chat" -> {
                val prompt = payload.get("prompt")?.asText() ?: return
                val sessionId = payload.get("sessionId")?.asText()
                claudeProcessService.startChat(prompt, sessionId, session)
            }
            "workflow" -> {
                val workflow = payload.get("workflow")?.asText() ?: return
                val filePath = payload.get("uploadedFilePath")?.asText() ?: return
                claudeProcessService.startWorkflow(workflow, filePath, session)
            }
            "cancel" -> {
                claudeProcessService.cancelProcess(session.id)
            }
            else -> log.warn("Unknown action: {}", action)
        }
    }

    override fun afterConnectionClosed(
        session: WebSocketSession,
        status: CloseStatus,
    ) {
        sessions.remove(session.id)
        claudeProcessService.cancelProcess(session.id)
        log.info("WebSocket disconnected: {}", session.id)
    }

    private fun broadcastQuestionEvent(question: Question) {
        val message =
            WebSocketMessage(
                type = "question",
                questionId = question.id,
                questions = question.questions,
            )
        val json = objectMapper.writeValueAsString(message)
        sessions.values.forEach { session ->
            try {
                if (session.isOpen) {
                    synchronized(session) {
                        session.sendMessage(TextMessage(json))
                    }
                }
            } catch (e: Exception) {
                log.error("Failed to broadcast question to session {}: {}", session.id, e.message)
            }
        }
    }
}
