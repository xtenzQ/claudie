package com.claudie.controller

import com.claudie.model.AgentFile
import com.claudie.service.AgentService
import com.ninjasquad.springmockk.MockkBean
import io.mockk.every
import io.mockk.justRun
import io.mockk.verify
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest
import org.springframework.http.MediaType
import org.springframework.mock.web.MockMultipartFile
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status

@WebMvcTest(AgentController::class)
class AgentControllerTest {
    @Autowired
    private lateinit var mockMvc: MockMvc

    @MockkBean
    private lateinit var agentService: AgentService

    @Test
    fun `GET agents returns list of agent files`() {
        // given
        val files =
            listOf(
                AgentFile("commands", "greet", "A greeting", null, null, "Hello"),
            )
        every { agentService.listFiles("commands") } returns files

        // when / then
        mockMvc
            .perform(get("/api/agents").param("type", "commands"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$[0].name").value("greet"))
            .andExpect(jsonPath("$[0].type").value("commands"))
            .andExpect(jsonPath("$[0].description").value("A greeting"))
    }

    @Test
    fun `GET agents returns empty list when no files`() {
        // given
        every { agentService.listFiles("agents") } returns emptyList()

        // when / then
        mockMvc
            .perform(get("/api/agents").param("type", "agents"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$").isArray)
            .andExpect(jsonPath("$").isEmpty)
    }

    @Test
    fun `GET agent by type and name returns file`() {
        // given
        val file = AgentFile("commands", "test-cmd", null, null, null, "Test content")
        every { agentService.getFile("commands", "test-cmd") } returns file

        // when / then
        mockMvc
            .perform(get("/api/agents/commands/test-cmd"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.name").value("test-cmd"))
            .andExpect(jsonPath("$.content").value("Test content"))
    }

    @Test
    fun `POST creates new agent file`() {
        // given
        val file = AgentFile("commands", "new-cmd", null, null, null, "New content")
        every { agentService.createFile("commands", "new-cmd", "New content") } returns file

        // when / then
        mockMvc
            .perform(
                post("/api/agents/commands")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""{"name":"new-cmd","content":"New content"}"""),
            ).andExpect(status().isOk)
            .andExpect(jsonPath("$.name").value("new-cmd"))

        verify { agentService.createFile("commands", "new-cmd", "New content") }
    }

    @Test
    fun `PUT updates existing agent file`() {
        // given
        val file = AgentFile("commands", "update-cmd", null, null, null, "Updated content")
        every { agentService.updateFile("commands", "update-cmd", "Updated content") } returns file

        // when / then
        mockMvc
            .perform(
                put("/api/agents/commands/update-cmd")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""{"content":"Updated content"}"""),
            ).andExpect(status().isOk)
            .andExpect(jsonPath("$.content").value("Updated content"))

        verify { agentService.updateFile("commands", "update-cmd", "Updated content") }
    }

    @Test
    fun `DELETE removes agent file`() {
        // given
        justRun { agentService.deleteFile("commands", "old-cmd") }

        // when / then
        mockMvc
            .perform(delete("/api/agents/commands/old-cmd"))
            .andExpect(status().isOk)

        verify { agentService.deleteFile("commands", "old-cmd") }
    }

    @Test
    fun `POST import uploads zip and returns imported files`() {
        // given
        val zipFile = MockMultipartFile("file", "agents.zip", "application/zip", byteArrayOf(1, 2, 3))
        every { agentService.importZip(any()) } returns listOf("commands/greet.md", "agents/helper.md")

        // when / then
        mockMvc
            .perform(multipart("/api/agents/import").file(zipFile))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.imported[0]").value("commands/greet.md"))
            .andExpect(jsonPath("$.imported[1]").value("agents/helper.md"))
    }

    @Test
    fun `POST import returns empty list when no files imported`() {
        // given
        val zipFile = MockMultipartFile("file", "empty.zip", "application/zip", byteArrayOf(1, 2))
        every { agentService.importZip(any()) } returns emptyList()

        // when / then
        mockMvc
            .perform(multipart("/api/agents/import").file(zipFile))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.imported").isArray)
            .andExpect(jsonPath("$.imported").isEmpty)
    }

    @Test
    fun `GET agent returns 400 when service throws IllegalArgumentException`() {
        // given
        every { agentService.getFile("commands", "bad") } throws IllegalArgumentException("File not found: bad")

        // when / then
        mockMvc
            .perform(get("/api/agents/commands/bad"))
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.error").value("File not found: bad"))
    }
}
