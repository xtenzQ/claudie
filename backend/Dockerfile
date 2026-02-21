FROM node:18-slim AS mcp-build
WORKDIR /build
COPY mcp-server/package.json mcp-server/package-lock.json ./
RUN npm ci
COPY mcp-server/ ./
RUN npm run build

FROM eclipse-temurin:21-jdk AS backend-build
WORKDIR /build
COPY backend/gradlew backend/gradlew
COPY backend/gradle backend/gradle
COPY backend/build.gradle.kts backend/settings.gradle.kts ./
RUN ./gradlew --no-daemon dependencies || true
COPY backend/src src
RUN ./gradlew --no-daemon bootJar -x test

FROM eclipse-temurin:21-jre-noble
RUN apt-get update && \
    apt-get install -y --no-install-recommends nodejs bsdutils && \
    rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=backend-build /build/build/libs/*.jar app.jar
COPY --from=mcp-build /build/dist mcp-server/dist
RUN mkdir -p /app/data /app/workdir
ENV CLAUDE_MCP_SERVER_PATH=/app/mcp-server/dist/index.js
ENV CLAUDE_WORKING_DIR=/app/workdir
ENV CLAUDIE_DB_PATH=/app/data/claudie.db
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
