package com.claudie.service

import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.mock.web.MockMultipartFile
import java.io.ByteArrayOutputStream
import java.nio.file.Files
import java.nio.file.Path
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import kotlin.io.path.ExperimentalPathApi
import kotlin.io.path.deleteRecursively
import kotlin.io.path.writeText

@OptIn(ExperimentalPathApi::class)
class AgentServiceTest {
    private lateinit var tempDir: Path
    private lateinit var agentService: AgentService

    @BeforeEach
    fun setUp() {
        tempDir = Files.createTempDirectory("agent-service-test")
        agentService = AgentService(tempDir.toString())
    }

    @AfterEach
    fun tearDown() {
        tempDir.deleteRecursively()
    }

    @Test
    fun `listFiles returns empty list when directory does not exist`() {
        // when
        val result = agentService.listFiles("commands")

        // then
        assertTrue(result.isEmpty())
    }

    @Test
    fun `listFiles returns markdown files from directory`() {
        // given
        val dir = agentService.getDirectory("commands")
        Files.createDirectories(dir)
        dir.resolve("test-cmd.md").writeText("# Test command")
        dir.resolve("other.txt").writeText("not a markdown file")

        // when
        val result = agentService.listFiles("commands")

        // then
        assertEquals(1, result.size)
        assertEquals("test-cmd", result[0].name)
        assertEquals("commands", result[0].type)
        assertEquals("# Test command", result[0].content)
    }

    @Test
    fun `listFiles parses frontmatter from files`() {
        // given
        val dir = agentService.getDirectory("agents")
        Files.createDirectories(dir)
        val content =
            """
            |---
            |description: A test agent
            |model: claude-3-5-sonnet
            |allowed-tools:
            |  - Read
            |  - Write
            |---
            |Agent body here
            """.trimMargin()
        dir.resolve("my-agent.md").writeText(content)

        // when
        val result = agentService.listFiles("agents")

        // then
        assertEquals(1, result.size)
        assertEquals("my-agent", result[0].name)
        assertEquals("A test agent", result[0].description)
        assertEquals("claude-3-5-sonnet", result[0].model)
        assertEquals(listOf("Read", "Write"), result[0].allowedTools)
    }

    @Test
    fun `getFile returns file by name`() {
        // given
        val dir = agentService.getDirectory("commands")
        Files.createDirectories(dir)
        dir.resolve("hello.md").writeText("Hello content")

        // when
        val result = agentService.getFile("commands", "hello")

        // then
        assertEquals("hello", result.name)
        assertEquals("commands", result.type)
        assertEquals("Hello content", result.content)
    }

    @Test
    fun `getFile throws when file does not exist`() {
        // when / then
        val exception =
            assertThrows<IllegalArgumentException> {
                agentService.getFile("commands", "nonexistent")
            }
        assertTrue(exception.message!!.contains("File not found"))
    }

    @Test
    fun `getFile throws when name is invalid`() {
        // when / then
        val exception =
            assertThrows<IllegalArgumentException> {
                agentService.getFile("commands", "INVALID_NAME")
            }
        assertTrue(exception.message!!.contains("Invalid name"))
    }

    @Test
    fun `createFile creates a new file and returns it`() {
        // given
        val content = "New command content"

        // when
        val result = agentService.createFile("commands", "new-cmd", content)

        // then
        assertEquals("new-cmd", result.name)
        assertEquals("commands", result.type)
        assertEquals(content, result.content)
        assertTrue(
            agentService
                .getDirectory("commands")
                .resolve("new-cmd.md")
                .toFile()
                .exists(),
        )
    }

    @Test
    fun `createFile throws when file already exists`() {
        // given
        agentService.createFile("commands", "existing", "content")

        // when / then
        val exception =
            assertThrows<IllegalArgumentException> {
                agentService.createFile("commands", "existing", "other content")
            }
        assertTrue(exception.message!!.contains("File already exists"))
    }

    @Test
    fun `createFile throws when name is invalid`() {
        // when / then
        val exception =
            assertThrows<IllegalArgumentException> {
                agentService.createFile("commands", "Bad Name!", "content")
            }
        assertTrue(exception.message!!.contains("Invalid name"))
    }

    @Test
    fun `updateFile updates existing file content`() {
        // given
        agentService.createFile("commands", "update-me", "old content")

        // when
        val result = agentService.updateFile("commands", "update-me", "new content")

        // then
        assertEquals("update-me", result.name)
        assertEquals("new content", result.content)
    }

    @Test
    fun `updateFile throws when file does not exist`() {
        // when / then
        val exception =
            assertThrows<IllegalArgumentException> {
                agentService.updateFile("commands", "no-file", "content")
            }
        assertTrue(exception.message!!.contains("File not found"))
    }

    @Test
    fun `deleteFile removes existing file`() {
        // given
        agentService.createFile("commands", "delete-me", "content")

        // when
        agentService.deleteFile("commands", "delete-me")

        // then
        val files = agentService.listFiles("commands")
        assertTrue(files.isEmpty())
    }

    @Test
    fun `deleteFile throws when file does not exist`() {
        // when / then
        val exception =
            assertThrows<IllegalArgumentException> {
                agentService.deleteFile("commands", "no-file")
            }
        assertTrue(exception.message!!.contains("File not found"))
    }

    @Test
    fun `parseFrontmatter parses valid yaml frontmatter`() {
        // given
        val content =
            """
            |---
            |description: My description
            |model: sonnet
            |---
            |Body text
            """.trimMargin()

        // when
        val result = agentService.parseFrontmatter(content)

        // then
        assertEquals("My description", result["description"])
        assertEquals("sonnet", result["model"])
    }

    @Test
    fun `parseFrontmatter returns empty map when no frontmatter`() {
        // given
        val content = "Just plain content"

        // when
        val result = agentService.parseFrontmatter(content)

        // then
        assertTrue(result.isEmpty())
    }

    @Test
    fun `parseFrontmatter returns empty map when frontmatter is not closed`() {
        // given
        val content = "---\ndescription: test\nno closing"

        // when
        val result = agentService.parseFrontmatter(content)

        // then
        assertTrue(result.isEmpty())
    }

    @Test
    fun `parseFrontmatter returns empty map when frontmatter body is empty`() {
        // given
        val content = "---\n---\nBody text"

        // when
        val result = agentService.parseFrontmatter(content)

        // then
        assertTrue(result.isEmpty())
    }

    @Test
    fun `importZip imports markdown files from zip with correct type directories`() {
        // given
        val zipBytes = createTestZip(mapOf("commands/greet.md" to "Hello command"))
        val zipFile = MockMultipartFile("file", "test.zip", "application/zip", zipBytes)

        // when
        val result = agentService.importZip(zipFile)

        // then
        assertEquals(1, result.size)
        assertEquals("commands/greet.md", result[0])
        val imported = agentService.getFile("commands", "greet")
        assertEquals("Hello command", imported.content)
    }

    @Test
    fun `importZip skips non-markdown files`() {
        // given
        val zipBytes = createTestZip(mapOf("commands/readme.txt" to "Not markdown"))
        val zipFile = MockMultipartFile("file", "test.zip", "application/zip", zipBytes)

        // when
        val result = agentService.importZip(zipFile)

        // then
        assertTrue(result.isEmpty())
    }

    @Test
    fun `importZip skips OS artifact files`() {
        // given
        val zipBytes = createTestZip(mapOf("commands/.DS_Store" to "artifact"))
        val zipFile = MockMultipartFile("file", "test.zip", "application/zip", zipBytes)

        // when
        val result = agentService.importZip(zipFile)

        // then
        assertTrue(result.isEmpty())
    }

    @Test
    fun `importZip skips entries without valid type directory`() {
        // given
        val zipBytes = createTestZip(mapOf("random/file.md" to "No type"))
        val zipFile = MockMultipartFile("file", "test.zip", "application/zip", zipBytes)

        // when
        val result = agentService.importZip(zipFile)

        // then
        assertTrue(result.isEmpty())
    }

    @Test
    fun `importZip handles agents type directory`() {
        // given
        val zipBytes = createTestZip(mapOf("agents/helper.md" to "Agent content"))
        val zipFile = MockMultipartFile("file", "test.zip", "application/zip", zipBytes)

        // when
        val result = agentService.importZip(zipFile)

        // then
        assertEquals(1, result.size)
        assertEquals("agents/helper.md", result[0])
    }

    @Test
    fun `getFile returns frontmatter fields as null when not present`() {
        // given
        val dir = agentService.getDirectory("commands")
        Files.createDirectories(dir)
        dir.resolve("simple.md").writeText("No frontmatter here")

        // when
        val result = agentService.getFile("commands", "simple")

        // then
        assertNull(result.description)
        assertNull(result.allowedTools)
        assertNull(result.model)
        assertNotNull(result.content)
    }

    private fun createTestZip(entries: Map<String, String>): ByteArray {
        val baos = ByteArrayOutputStream()
        ZipOutputStream(baos).use { zos ->
            entries.forEach { (name, content) ->
                zos.putNextEntry(ZipEntry(name))
                zos.write(content.toByteArray())
                zos.closeEntry()
            }
        }
        return baos.toByteArray()
    }
}
