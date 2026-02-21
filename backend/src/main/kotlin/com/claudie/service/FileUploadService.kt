package com.claudie.service

import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service
import org.springframework.web.multipart.MultipartFile
import java.nio.file.Files
import java.nio.file.Path
import java.util.UUID

@Service
class FileUploadService(
    @Value("\${claude.upload-directory}") private val uploadDirectory: String,
) {
    private val uploadPath: Path = Path.of(uploadDirectory)

    init {
        Files.createDirectories(uploadPath)
    }

    fun saveFile(file: MultipartFile): String {
        val extension = file.originalFilename?.substringAfterLast('.', "") ?: ""
        val fileName =
            if (extension.isNotEmpty()) {
                "${UUID.randomUUID()}.$extension"
            } else {
                UUID.randomUUID().toString()
            }
        val targetPath = uploadPath.resolve(fileName)
        file.transferTo(targetPath)
        return targetPath.toAbsolutePath().toString()
    }
}
