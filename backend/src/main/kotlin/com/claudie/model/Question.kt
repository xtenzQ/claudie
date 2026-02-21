package com.claudie.model

import com.fasterxml.jackson.databind.JsonNode
import java.time.Instant

data class Question(
    val id: String,
    val questions: JsonNode,
    val status: QuestionStatus,
    val answers: JsonNode? = null,
    val createdAt: Instant = Instant.now(),
)

enum class QuestionStatus {
    PENDING,
    ANSWERED,
    DECLINED,
}
