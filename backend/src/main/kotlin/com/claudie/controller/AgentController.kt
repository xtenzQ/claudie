package com.claudie.controller

import com.claudie.model.AgentFile
import com.claudie.service.AgentService
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile

data class CreateAgentRequest(
    val name: String,
    val content: String,
)

data class UpdateAgentRequest(
    val content: String,
)

@RestController
@RequestMapping("/api/agents")
class AgentController(
    private val agentService: AgentService,
) {
    @GetMapping
    fun listFiles(
        @RequestParam type: String,
    ): List<AgentFile> = agentService.listFiles(type)

    @GetMapping("/{type}/{name}")
    fun getFile(
        @PathVariable type: String,
        @PathVariable name: String,
    ): AgentFile = agentService.getFile(type, name)

    @PostMapping("/{type}")
    fun createFile(
        @PathVariable type: String,
        @RequestBody request: CreateAgentRequest,
    ): AgentFile = agentService.createFile(type, request.name, request.content)

    @PutMapping("/{type}/{name}")
    fun updateFile(
        @PathVariable type: String,
        @PathVariable name: String,
        @RequestBody request: UpdateAgentRequest,
    ): AgentFile = agentService.updateFile(type, name, request.content)

    @DeleteMapping("/{type}/{name}")
    fun deleteFile(
        @PathVariable type: String,
        @PathVariable name: String,
    ) = agentService.deleteFile(type, name)

    @PostMapping("/import")
    fun importZip(
        @RequestParam("file") file: MultipartFile,
    ): Map<String, List<String>> {
        val imported = agentService.importZip(file)
        return mapOf("imported" to imported)
    }
}
