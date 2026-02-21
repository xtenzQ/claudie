package com.claudie.controller

import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

data class SessionInfo(
    val sessionId: String,
    val title: String,
    val createdAt: String,
)

@RestController
@RequestMapping("/api/chat")
class ChatController {
    private val sessions = mutableListOf<SessionInfo>()

    @GetMapping("/sessions")
    fun listSessions(): List<SessionInfo> = sessions.toList()

    @PostMapping("/sessions")
    fun createSession(
        @RequestBody session: SessionInfo,
    ): SessionInfo {
        sessions.add(session)
        return session
    }
}
