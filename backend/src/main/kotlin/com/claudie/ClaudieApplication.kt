package com.claudie

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication

@SpringBootApplication
class ClaudieApplication

fun main(args: Array<String>) {
    runApplication<ClaudieApplication>(*args)
}
