package com.claudie.service

import com.fasterxml.jackson.databind.ObjectMapper
import jakarta.annotation.PostConstruct
import jakarta.annotation.PreDestroy
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service
import org.springframework.web.socket.TextMessage
import org.springframework.web.socket.WebSocketSession
import java.io.File
import java.nio.file.Files
import java.util.concurrent.ConcurrentHashMap

@Service
class ClaudeProcessService(
    @Value("\${claude.cli-path}") private val cliPath: String,
    @Value("\${claude.working-directory}") private val workingDirectory: String,
    @Value("\${claude.mcp-server-path}") private val mcpServerPath: String,
    private val agentService: AgentService,
    private val objectMapper: ObjectMapper,
) {
    private val log = LoggerFactory.getLogger(ClaudeProcessService::class.java)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val activeProcesses = ConcurrentHashMap<String, Process>()
    private lateinit var mcpConfigPath: String

    @PostConstruct
    fun init() {
        mcpConfigPath = buildMcpConfigFile()
        log.info("Claude CLI: {}", cliPath)
        log.info("Working directory: {}", File(workingDirectory).canonicalPath)
        log.info("MCP config: {}", mcpConfigPath)
    }

    fun startChat(
        prompt: String,
        sessionId: String?,
        wsSession: WebSocketSession,
    ) {
        val command =
            mutableListOf(
                cliPath,
                "-p",
                prompt,
                "--output-format",
                "stream-json",
                "--verbose",
                "--include-partial-messages",
                "--disallowedTools",
                "AskUserQuestion",
                "--allowedTools",
                "Read Glob Grep WebSearch WebFetch",
                "--mcp-config",
                mcpConfigPath,
            )
        if (sessionId != null) {
            command.addAll(listOf("--session-id", sessionId))
        }
        launchProcess(command, wsSession)
    }

    fun startWorkflow(
        commandName: String,
        filePath: String,
        wsSession: WebSocketSession,
    ) {
        val agentFile = agentService.getFile("commands", commandName)
        val frontmatter = agentService.parseFrontmatter(agentFile.content)
        val command =
            mutableListOf(
                cliPath,
                "-p",
                "/$commandName @$filePath",
                "--output-format",
                "stream-json",
                "--verbose",
                "--include-partial-messages",
                "--disallowedTools",
                "AskUserQuestion",
                "--mcp-config",
                mcpConfigPath,
            )

        @Suppress("UNCHECKED_CAST")
        val allowedTools = frontmatter["allowed-tools"] as? List<String>
        if (!allowedTools.isNullOrEmpty()) {
            command.addAll(listOf("--allowedTools", allowedTools.joinToString(" ")))
        } else {
            command.add("--dangerously-skip-permissions")
        }
        val model = frontmatter["model"] as? String
        if (model != null) {
            command.addAll(listOf("--model", model))
        }
        launchProcess(command, wsSession)
    }

    fun cancelProcess(wsSessionId: String) {
        activeProcesses.remove(wsSessionId)?.destroyForcibly()
    }

    @PreDestroy
    fun cleanup() {
        activeProcesses.values.forEach { it.destroyForcibly() }
        activeProcesses.clear()
    }

    private fun buildMcpConfigFile(): String {
        val resolvedMcpPath = File(mcpServerPath).canonicalPath
        val config =
            mapOf(
                "mcpServers" to
                    mapOf(
                        "claudie" to
                            mapOf(
                                "command" to "node",
                                "args" to listOf(resolvedMcpPath),
                                "env" to mapOf("BACKEND_URL" to "http://localhost:8080"),
                            ),
                    ),
            )
        val tempFile = Files.createTempFile("claudie-mcp-config", ".json").toFile()
        tempFile.deleteOnExit()
        objectMapper.writeValue(tempFile, config)
        return tempFile.absolutePath
    }

    private fun launchProcess(
        command: List<String>,
        wsSession: WebSocketSession,
    ) {
        val sessionId = wsSession.id
        scope.launch {
            var process: Process? = null
            try {
                val wrappedCommand =
                    listOf("script", "-q", "/dev/null") + command
                val processBuilder =
                    ProcessBuilder(wrappedCommand)
                        .directory(File(workingDirectory).canonicalFile)
                        .redirectErrorStream(false)
                process = processBuilder.start()
                activeProcesses[sessionId] = process

                launch {
                    process.errorStream.bufferedReader().useLines { lines ->
                        lines.forEach { line -> log.debug("claude stderr: {}", line) }
                    }
                }

                process.inputStream.bufferedReader().useLines { lines ->
                    lines.forEach { line ->
                        if (wsSession.isOpen) {
                            synchronized(wsSession) {
                                wsSession.sendMessage(TextMessage(line))
                            }
                        }
                    }
                }

                process.waitFor()

                if (wsSession.isOpen) {
                    val doneMessage = objectMapper.writeValueAsString(mapOf("type" to "done"))
                    synchronized(wsSession) {
                        wsSession.sendMessage(TextMessage(doneMessage))
                    }
                }
            } catch (e: Exception) {
                log.error("Process error for session {}: {}", sessionId, e.message, e)
                if (wsSession.isOpen) {
                    val errorMessage =
                        objectMapper.writeValueAsString(
                            mapOf("type" to "error", "message" to (e.message ?: "Unknown error")),
                        )
                    try {
                        synchronized(wsSession) {
                            wsSession.sendMessage(TextMessage(errorMessage))
                        }
                    } catch (sendError: Exception) {
                        log.error("Failed to send error to session {}: {}", sessionId, sendError.message)
                    }
                }
            } finally {
                activeProcesses.remove(sessionId)
                process?.destroyForcibly()
            }
        }
    }
}
