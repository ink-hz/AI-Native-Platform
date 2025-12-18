# AI-Native Platform Knowledge Base

## Project Overview

AI-Native Platform is a comprehensive full-stack application built with Next.js 15 that provides AI-powered development tools for three primary use cases: resume analysis with intelligent interview generation, code repository analysis with automated documentation, and a Multi-AI Context Protocol (MCP) for universal AI model integration.

The platform is designed to serve recruiters and HR teams who need automated resume analysis and interview question generation, development teams who require intelligent code repository analysis, and AI application developers who want standardized access to knowledge bases for any AI model.

## Technical Architecture

### Core Technology Stack

The platform is built on Next.js 15 with React 19.1.0 for the frontend, using Tailwind CSS and Radix UI components for styling. The backend leverages Next.js API Routes with Prisma ORM 6 connecting to PostgreSQL for data persistence. AI integration follows a multi-provider fallback pattern supporting DeepSeek as the primary provider with Anthropic and OpenAI as fallbacks.

### Directory Structure

The source code is organized under `src/` with the following key directories:

The `src/app/` directory contains the Next.js 15 app router pages and API routes. API endpoints are located in `src/app/api/` covering resume processing, interview generation, MCP protocol, code analysis, AI agent chat, and health checks. Frontend pages include the dashboard for repository management, knowledge base browser, AI agent interface, and analysis tools.

The `src/lib/` directory houses core business logic including `deepseek-ai.ts` for AI service integration, `resume-parser.ts` for multi-format resume parsing, `privacy-filter.ts` for PII redaction, `mcp-service.ts` for knowledge base management, `error-handler.ts` for centralized error handling, and the `analysis-engine/` subdirectory for code repository analysis.

The `src/components/` directory contains reusable React components with a `ui/` subdirectory for Radix-based UI primitives like buttons, cards, inputs, and a custom Mermaid diagram renderer.

The `prisma/` directory contains the database schema definition in `schema.prisma` defining models for Users, Projects, ProjectFiles, Conversations, Messages, and AnalysisResults.

## Core Systems

### Resume Analysis System

The resume analysis system provides end-to-end processing of candidate resumes with AI-powered insights. The flow begins with file upload supporting PDF, Word, and plain text formats. The `parseResume()` function in `src/lib/resume-parser.ts` handles multi-format extraction using pdf-parse for PDFs and mammoth for Word documents.

After parsing, the content passes through the privacy filter which removes six types of personally identifiable information: phone numbers (Chinese and international formats), email addresses (preserving domain for technical context), ID numbers, detailed addresses (preserving city information), bank card numbers, and social media accounts. The filter uses regex patterns defined in `src/lib/privacy-filter.ts` and outputs a `FilteredResumeContent` object containing the sanitized text and metadata about removed fields.

The parsed resume is then analyzed by the AI service to extract technical keywords from a predefined list of 60+ technologies, identify projects with their tech stacks, extract work experience with company and position details, and infer experience level (JUNIOR, MID, SENIOR, LEAD, PRINCIPAL) based on keywords and work history.

### Interview Generation System

The interview system generates personalized technical interview questions based on candidate profiles and job requirements. The `DeepSeekAI` class in `src/lib/deepseek-ai.ts` provides the core functionality through several methods.

The `generateInterviewQuestions()` method creates questions using a weighted prompt construction: 30% based on job responsibilities, 25% on job requirements, 35% on AI-generated candidate profile, and 10% on basic job information. Questions are categorized by type (technical, behavioral, system-design, coding, scenario) and difficulty (easy, medium, hard).

The `evaluateAnswer()` method provides multi-dimensional scoring of candidate responses across technical accuracy (25%), thought clarity (25%), completeness (25%), and practical experience (25%). It returns scores, feedback, strengths, areas for improvement, and suggested learning resources.

Additional methods include `generateFollowUp()` for creating follow-up questions based on candidate answers, `generateBestAnswer()` for generating model answers, and `generateInterviewReport()` for comprehensive candidate assessment.

### Code Repository Analysis Engine

The analysis engine in `src/lib/analysis-engine/` provides intelligent code repository analysis with 95%+ accuracy across 30+ programming languages. The system uses a rule-driven multi-evidence aggregation approach combining file patterns (40% weight), dependency analysis (30% weight), and project structure (30% weight) with a 0.8 confidence threshold for technology detection.

The `AnalysisEngine` class orchestrates the analysis pipeline: cloning the GitHub repository, scanning the file system, identifying the technology stack using the intelligent analyzer, analyzing directory structure, calculating code metrics, and generating project information. For advanced analysis types (architecture, requirements, API docs), it invokes the enhanced analyzer for deeper insights.

Six analysis types are supported: FULL_PROJECT for comprehensive analysis, CODE_STRUCTURE for code organization, DEPENDENCY_GRAPH for dependency relationships, COMPLEXITY_ANALYSIS for code complexity metrics, SECURITY_SCAN for security issues, and PERFORMANCE_REVIEW for performance optimization opportunities.

### MCP Protocol Service

The Multi-AI Context Protocol (MCP) provides a standardized interface for AI models to access the knowledge base. The service is implemented in `src/lib/mcp-service.ts` as a singleton `MCPDocumentService` class that manages document loading, searching, and context generation.

The MCP API at `/api/mcp` supports several actions through GET requests: `info` returns service metadata and available endpoints, `search` performs document search with relevance scoring, `retrieve` fetches complete document content by ID, `context` generates AI-ready context from relevant documents, and `list` returns documents optionally filtered by type.

POST requests support `batch_search` for processing multiple queries in parallel, `semantic_search` for enhanced relevance matching, and `refresh` for reloading the knowledge base.

The service implements relevance scoring based on term frequency and title matching, extracts relevant sections with configurable context windows, and supports 50x performance improvement through dynamic caching.

### AI Agent Chat System

The AI agent provides conversational access to the knowledge base through the `/api/ai-agent/chat` endpoint. It supports two modes: standard mode with 4K tokens and MAX mode with 8K tokens for extended context analysis.

The chat flow retrieves relevant context from the MCP service based on the user's message, constructs a system prompt with the knowledge base context, includes conversation history for multi-turn dialogue, and generates responses using the configured AI provider.

The frontend in `src/app/ai-agent/page.tsx` provides a rich chat interface with markdown rendering, syntax highlighting via Prism, Mermaid diagram support, and example questions to help users get started.

## Database Schema

The Prisma schema defines the following core models:

The `User` model stores user accounts with email, password, name, avatar, and role (DEVELOPER, TEAM_LEAD, ARCHITECT, ADMIN). Users own projects and conversations.

The `Project` model represents analyzed code repositories with name, description, repository URL, branch, analysis status (PENDING, IN_PROGRESS, COMPLETED, FAILED, CANCELLED), progress percentage, and statistics (total files, total lines, languages as JSON). Projects contain files, conversations, and analysis results.

The `ProjectFile` model stores individual file metadata including path, name, extension, size, language, line count, complexity score, and parsed code structure (functions, classes, imports, exports as JSON arrays). Files support semantic search through summary and keywords fields.

The `Conversation` model represents chat sessions optionally linked to projects, containing messages with timestamps.

The `Message` model stores individual messages with role (USER, ASSISTANT, SYSTEM), content, context files (JSON array), context type (CODE_EXPLANATION, CODE_REVIEW, REFACTORING, DEBUGGING, FEATURE_DEVELOPMENT, ARCHITECTURE_DISCUSSION), and AI metadata (model, tokens used, response time).

The `AnalysisResult` model stores analysis outputs with type, status, result data (JSON), summary, insights array, recommendations array, and performance metrics (processing time, file count, error count).

## API Endpoints

### Resume and Interview APIs

POST `/api/resume/upload` accepts file uploads and returns parsed resume data with AI analysis. GET `/api/resume/ai-profile/[id]` retrieves the AI-generated profile for a specific resume.

POST `/api/interview/generate` creates personalized interview questions based on resume ID, job data, and question count. POST `/api/interview/evaluate` scores candidate answers with multi-dimensional feedback.

### Analysis APIs

POST `/api/analysis` initiates repository analysis with project name, GitHub URL, branch, and selected analysis types. GET `/api/analysis` lists all analysis tasks with pagination and status filtering. GET `/api/analysis/[id]` retrieves detailed results for a specific analysis.

### MCP and AI Agent APIs

GET/POST `/api/mcp` provides MCP protocol access with actions for search, retrieve, context generation, and batch operations. POST `/api/ai-agent/chat` handles conversational AI with knowledge base context. GET `/api/ai-agent/documents` lists available knowledge base documents.

### Project and Document APIs

GET `/api/projects` lists analyzed projects with filtering and pagination. GET `/api/projects/[id]` retrieves project details with analysis results. GET `/api/documents` lists knowledge base documents. GET `/api/documents/[id]` retrieves full document content.

### System APIs

GET `/api/health` performs health checks verifying database connectivity, required environment variables, and AI service configuration.

## Error Handling

The platform implements centralized error handling through `src/lib/error-handler.ts`. The `AppError` class extends Error with additional fields for error code, HTTP status code, operational flag, and optional details.

The `ErrorCode` enum defines 16 standardized error types covering authentication (UNAUTHORIZED, FORBIDDEN), validation (INVALID_INPUT, MISSING_REQUIRED_FIELD), business logic (RESUME_NOT_FOUND, AI_SERVICE_UNAVAILABLE, INTERVIEW_NOT_FOUND), system errors (DATABASE_ERROR, EXTERNAL_SERVICE_ERROR, INTERNAL_SERVER_ERROR), and file handling (FILE_UPLOAD_ERROR, FILE_SIZE_EXCEEDED, UNSUPPORTED_FILE_TYPE).

The `errorFactory` object provides convenience methods for creating common errors. The `handleApiError()` function processes errors and returns appropriate NextResponse objects with dev/prod mode distinction for error details. The `withErrorHandler()` higher-order function wraps API route handlers for automatic error catching.

Input validation utilities in the `validate` object provide methods for required fields, type checking (string, number, array), email format, and length constraints, all throwing AppError on validation failure.

## Configuration

### Environment Variables

Required variables include DATABASE_URL for PostgreSQL connection, NEXTAUTH_URL and NEXTAUTH_SECRET for authentication. At least one AI service key is required: DEEPSEEK_API_KEY (primary), ANTHROPIC_API_KEY (fallback), or OPENAI_API_KEY (fallback).

Optional variables include UPLOAD_MAX_SIZE (default 10MB), INTERVIEW_DURATION_DEV (30 minutes), INTERVIEW_DURATION_PROD (60 minutes), and REDIS_URL for caching.

### Next.js Configuration

The `next.config.ts` sets output to standalone for Docker deployment, excludes native packages (@prisma/client, pdf-parse, mammoth) from webpack bundling via serverExternalPackages, and configures CORS headers for API routes.

## Development Scripts

The package.json defines scripts for development (`npm run dev` with Turbopack), database management (`npm run db:generate`, `db:push`, `db:migrate`, `db:reset`, `db:seed`, `db:studio`), building (`npm run build`), Docker operations (`npm run docker:build`, `docker:run`, `docker:stop`, `docker:logs`), and code quality (`npm run lint`).

## Frontend Pages

### Dashboard

The dashboard at `/dashboard` provides repository management with statistics overview (total repositories, completed analyses, generated documents, in-progress analyses), repository list with search and status filtering, and links to create new analyses or view the knowledge base.

### Knowledge Base

The knowledge base at `/knowledge-base` implements a GitBook-style document browser with a sidebar showing documents grouped by repository, search functionality, and a main content area rendering markdown with syntax highlighting and Mermaid diagram support.

### AI Agent

The AI agent at `/ai-agent` provides a chat interface for conversational access to the knowledge base with example questions, mode selection (standard/MAX), markdown rendering with code highlighting, and MCP integration documentation links.

### Analysis

The analysis page at `/analysis/new` allows users to submit new GitHub repositories for analysis by specifying project name, repository URL, branch, and selecting analysis types.

## Security Features

The platform implements comprehensive security through privacy filtering for PII in resumes, NextAuth-based authentication, input validation on all API endpoints, error message sanitization in production mode, and CORS configuration for API access control.

## Performance Optimizations

Performance is optimized through dynamic caching in the MCP service providing 50x improvement, Turbopack for fast development builds, standalone output for optimized production deployment, and serverExternalPackages to reduce bundle size.

## Deployment

Production deployment is supported through Docker with docker-compose, Nginx reverse proxy configuration in `deploy/nginx.conf` with SSL termination and static asset caching, and systemd service definition in `deploy/codemocklab.service` with resource limits and security sandboxing.
