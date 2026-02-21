package com.claudie.service

import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.mock.web.MockMultipartFile
import java.nio.file.Files
import java.nio.file.Path
import kotlin.io.path.ExperimentalPathApi
import kotlin.io.path.deleteRecursively
import kotlin.io.path.exists
import kotlin.io.path.readText

@OptIn(ExperimentalPathApi::class)
class FileUploadServiceTest {
    private lateinit var tempDir: Path
    private lateinit var fileUploadService: FileUploadService

    @BeforeEach
    fun setUp() {
        tempDir = Files.createTempDirectory("file-upload-test")
        fileUploadService = FileUploadService(tempDir.toString())
    }

    @AfterEach
    fun tearDown() {
        tempDir.deleteRecursively()
    }

    @Test
    fun `saveFile stores file and returns absolute path`() {
        // given
        val file = MockMultipartFile("file", "document.txt", "text/plain", "file content".toByteArray())

        // when
        val result = fileUploadService.saveFile(file)

        // then
        assertTrue(Path.of(result).exists())
        assertTrue(result.endsWith(".txt"))
        assertEquals("file content", Path.of(result).readText())
    }

    @Test
    fun `saveFile preserves file extension`() {
        // given
        val file = MockMultipartFile("file", "image.png", "image/png", byteArrayOf(1, 2, 3))

        // when
        val result = fileUploadService.saveFile(file)

        // then
        assertTrue(result.endsWith(".png"))
    }

    @Test
    fun `saveFile handles file without extension`() {
        // given
        val file = MockMultipartFile("file", "noext", "application/octet-stream", "data".toByteArray())

        // when
        val result = fileUploadService.saveFile(file)

        // then
        assertTrue(Path.of(result).exists())
    }

    @Test
    fun `saveFile handles null original filename`() {
        // given
        val file = MockMultipartFile("file", null, "text/plain", "content".toByteArray())

        // when
        val result = fileUploadService.saveFile(file)

        // then
        assertTrue(Path.of(result).exists())
    }

    @Test
    fun `saveFile saves to configured upload directory`() {
        // given
        val file = MockMultipartFile("file", "test.md", "text/markdown", "# Hello".toByteArray())

        // when
        val result = fileUploadService.saveFile(file)

        // then
        assertTrue(result.startsWith(tempDir.toAbsolutePath().toString()))
    }
}
