package com.claudie.model

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.Instant

@Entity
@Table(name = "chat_sessions")
class ChatSession(
    @Id
    @Column(name = "session_id")
    val sessionId: String,
    val title: String,
    val createdAt: Instant = Instant.now(),
)
