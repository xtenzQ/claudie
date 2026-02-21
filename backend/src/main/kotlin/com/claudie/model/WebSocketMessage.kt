package com.claudie.model

import com.fasterxml.jackson.databind.JsonNode

data class WebSocketMessage(
    val type: String,
    val questionId: String? = null,
    val questions: JsonNode? = null,
    val message: String? = null,
)
