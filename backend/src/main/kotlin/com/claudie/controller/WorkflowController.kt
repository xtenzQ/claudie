package com.claudie.controller

import com.claudie.service.FileUploadService
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile

@RestController
@RequestMapping("/api/workflow")
class WorkflowController(
    private val fileUploadService: FileUploadService,
) {
    @PostMapping("/upload")
    fun uploadFile(
        @RequestParam("file") file: MultipartFile,
    ): Map<String, String> {
        val filePath = fileUploadService.saveFile(file)
        return mapOf("filePath" to filePath)
    }
}
