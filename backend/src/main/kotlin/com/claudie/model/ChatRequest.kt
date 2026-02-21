package com.claudie.model

data class ChatRequest(
    val prompt: String,
    val sessionId: String? = null,
)
