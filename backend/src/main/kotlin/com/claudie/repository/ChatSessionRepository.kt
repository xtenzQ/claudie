package com.claudie.repository

import com.claudie.model.ChatSession
import org.springframework.data.jpa.repository.JpaRepository

interface ChatSessionRepository : JpaRepository<ChatSession, String> {
    fun findAllByOrderByCreatedAtDesc(): List<ChatSession>
}
