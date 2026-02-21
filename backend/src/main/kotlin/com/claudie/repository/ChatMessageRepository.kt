package com.claudie.repository

import com.claudie.model.ChatMessageEntity
import org.springframework.data.jpa.repository.JpaRepository

interface ChatMessageRepository : JpaRepository<ChatMessageEntity, Long> {
    fun findBySessionIdOrderByTimestampAsc(sessionId: String): List<ChatMessageEntity>
}
