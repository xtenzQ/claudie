package com.claudie.model

data class AgentFile(
    val type: String,
    val name: String,
    val description: String?,
    val allowedTools: List<String>?,
    val model: String?,
    val content: String,
)
