package com.claudie.service

import com.claudie.model.AgentFile
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service
import org.springframework.web.multipart.MultipartFile
import org.yaml.snakeyaml.Yaml
import java.nio.file.Files
import java.nio.file.Path
import java.util.zip.ZipInputStream
import kotlin.io.path.exists
import kotlin.io.path.isRegularFile
import kotlin.io.path.name
import kotlin.io.path.readText
import kotlin.io.path.writeText

@Service
class AgentService(
    @Value("\${claude.working-directory}") private val workingDirectory: String,
) {
    private val namePattern = Regex("[a-z0-9-]+")

    fun listFiles(type: String): List<AgentFile> {
        val directory = getDirectory(type)
        if (!directory.exists()) return emptyList()
        return Files
            .list(directory)
            .filter { it.isRegularFile() && it.name.endsWith(".md") }
            .map { readAgentFile(type, it) }
            .toList()
    }

    fun getFile(
        type: String,
        name: String,
    ): AgentFile {
        validateName(name)
        val filePath = getDirectory(type).resolve("$name.md")
        require(filePath.exists()) { "File not found: $name" }
        return readAgentFile(type, filePath)
    }

    fun createFile(
        type: String,
        name: String,
        content: String,
    ): AgentFile {
        validateName(name)
        val directory = getDirectory(type)
        Files.createDirectories(directory)
        val filePath = directory.resolve("$name.md")
        require(!filePath.exists()) { "File already exists: $name" }
        filePath.writeText(content)
        return readAgentFile(type, filePath)
    }

    fun updateFile(
        type: String,
        name: String,
        content: String,
    ): AgentFile {
        validateName(name)
        val filePath = getDirectory(type).resolve("$name.md")
        require(filePath.exists()) { "File not found: $name" }
        filePath.writeText(content)
        return readAgentFile(type, filePath)
    }

    fun deleteFile(
        type: String,
        name: String,
    ) {
        validateName(name)
        val filePath = getDirectory(type).resolve("$name.md")
        require(filePath.exists()) { "File not found: $name" }
        Files.delete(filePath)
    }

    fun importZip(zipFile: MultipartFile): List<String> {
        val importedFiles = mutableListOf<String>()
        ZipInputStream(zipFile.inputStream).use { zis ->
            var entry = zis.nextEntry
            while (entry != null) {
                val entryName = entry.name
                if (!entry.isDirectory && entryName.endsWith(".md") && !isOsArtifact(entryName)) {
                    val targetType = extractType(entryName)
                    if (targetType != null) {
                        val fileName = Path.of(entryName).fileName.toString()
                        val directory = getDirectory(targetType)
                        Files.createDirectories(directory)
                        val targetPath = directory.resolve(fileName)
                        targetPath.writeText(zis.bufferedReader().readText())
                        importedFiles.add("$targetType/$fileName")
                    }
                }
                zis.closeEntry()
                entry = zis.nextEntry
            }
        }
        return importedFiles
    }

    fun parseFrontmatter(content: String): Map<String, Any?> {
        if (!content.startsWith("---")) return emptyMap()
        val endIndex = content.indexOf("---", 3)
        if (endIndex == -1) return emptyMap()
        val yamlContent = content.substring(3, endIndex).trim()
        if (yamlContent.isEmpty()) return emptyMap()
        val yaml = Yaml()
        return yaml.load(yamlContent) ?: emptyMap()
    }

    fun getDirectory(type: String): Path = Path.of(workingDirectory, ".claude", type)

    private fun validateName(name: String) {
        require(namePattern.matches(name)) { "Invalid name: must match [a-z0-9-]+" }
    }

    private fun readAgentFile(
        type: String,
        path: Path,
    ): AgentFile {
        val content = path.readText()
        val frontmatter = parseFrontmatter(content)
        val name = path.name.removeSuffix(".md")
        @Suppress("UNCHECKED_CAST")
        return AgentFile(
            type = type,
            name = name,
            description = frontmatter["description"] as? String,
            allowedTools = frontmatter["allowed-tools"] as? List<String>,
            model = frontmatter["model"] as? String,
            content = content,
        )
    }

    private fun extractType(entryName: String): String? {
        val parts = Path.of(entryName)
        for (i in 0 until parts.nameCount) {
            val segment = parts.getName(i).toString()
            if (segment == "commands" || segment == "agents") return segment
        }
        return null
    }

    private fun isOsArtifact(name: String): Boolean {
        val fileName = Path.of(name).fileName.toString()
        return fileName.startsWith(".") || fileName == "__MACOSX" || fileName == "Thumbs.db" || fileName == ".DS_Store"
    }
}
