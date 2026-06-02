
# Stage 1: Dependency resolution
FROM eclipse-temurin:21-jdk-alpine AS deps
WORKDIR /app
COPY mvnw .
COPY .mvn/ .mvn/
COPY pom.xml .
RUN chmod +x mvnw && \
    ./mvnw dependency:go-offline -B --no-transfer-progress

# Stage 2: Build
FROM deps AS builder
WORKDIR /app
COPY src/ src/
RUN ./mvnw package -DskipTests -B --no-transfer-progress && \
    java -Djarmode=layertools -jar target/*.jar extract --destination target/extracted

# Stage 3: Runtime
FROM eclipse-temurin:21-jre-alpine AS runtime
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=builder --chown=appuser:appgroup /app/target/extracted/dependencies/ ./
COPY --from=builder --chown=appuser:appgroup /app/target/extracted/spring-boot-loader/ ./
COPY --from=builder --chown=appuser:appgroup /app/target/extracted/snapshot-dependencies/ ./
COPY --from=builder --chown=appuser:appgroup /app/target/extracted/application/ ./

USER appuser

ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -XX:InitialRAMPercentage=50.0 -Djava.security.egd=file:/dev/./urandom -Dspring.backgroundpreinitializer.ignore=true"
# Disable Spring Boot's docker-compose integration inside the container
# (lifecycle is managed by Docker Compose externally)
ENV SPRING_DOCKER_COMPOSE_ENABLED=false

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=90s --retries=5 \
  CMD wget -qO- http://localhost:8080/actuator/health | grep -q '"status":"UP"' || exit 1

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS org.springframework.boot.loader.launch.JarLauncher"]