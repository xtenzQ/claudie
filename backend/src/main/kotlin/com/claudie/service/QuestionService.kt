package com.claudie.service

import com.claudie.model.Question
import com.claudie.model.QuestionStatus
import com.fasterxml.jackson.databind.JsonNode
import org.springframework.stereotype.Service
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

@Service
class QuestionService {
    private val questions = ConcurrentHashMap<String, Question>()

    var onQuestionCreated: ((Question) -> Unit)? = null

    fun createQuestion(questionsJson: JsonNode): Question {
        val question =
            Question(
                id = UUID.randomUUID().toString(),
                questions = questionsJson,
                status = QuestionStatus.PENDING,
            )
        questions[question.id] = question
        onQuestionCreated?.invoke(question)
        return question
    }

    fun getQuestion(id: String): Question? = questions[id]

    fun answerQuestion(
        id: String,
        answers: JsonNode,
    ): Question {
        val existing = questions[id] ?: throw IllegalArgumentException("Question not found: $id")
        val updated = existing.copy(status = QuestionStatus.ANSWERED, answers = answers)
        questions[id] = updated
        return updated
    }

    fun declineQuestion(id: String): Question {
        val existing = questions[id] ?: throw IllegalArgumentException("Question not found: $id")
        val updated = existing.copy(status = QuestionStatus.DECLINED)
        questions[id] = updated
        return updated
    }
}
