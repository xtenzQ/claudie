package com.claudie.controller

import com.claudie.model.Question
import com.claudie.service.QuestionService
import com.fasterxml.jackson.databind.JsonNode
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.server.ResponseStatusException

data class CreateQuestionRequest(
    val questions: JsonNode,
)

data class CreateQuestionResponse(
    val questionId: String,
)

data class AnswerQuestionRequest(
    val answers: JsonNode,
)

@RestController
@RequestMapping("/api/questions")
class QuestionController(
    private val questionService: QuestionService,
) {
    @PostMapping
    fun createQuestion(
        @RequestBody request: CreateQuestionRequest,
    ): CreateQuestionResponse {
        val question = questionService.createQuestion(request.questions)
        return CreateQuestionResponse(questionId = question.id)
    }

    @GetMapping("/{id}")
    fun getQuestion(
        @PathVariable id: String,
    ): Question =
        questionService.getQuestion(id)
            ?: throw ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found")

    @PostMapping("/{id}/answer")
    fun answerQuestion(
        @PathVariable id: String,
        @RequestBody request: AnswerQuestionRequest,
    ): Question = questionService.answerQuestion(id, request.answers)

    @PostMapping("/{id}/decline")
    fun declineQuestion(
        @PathVariable id: String,
    ): Question = questionService.declineQuestion(id)
}
