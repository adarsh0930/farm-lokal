# Farm Lokal Backend Assignment

Scalable Node.js backend system built with TypeScript, Express, Prisma (MySQL), and Redis.

## 🛠️ Setup Instructions

### Prerequisites
- Node.js (v18+)
- MySQL (v8.0+)
- Redis

### Installation

1.  **Clone & Install Dependencies**
    ```bash
    npm install
    ```

2.  **Environment Variables**
    Copy `.env.example` to `.env` and update credentials:
    ```bash
    cp .env.example .env
    ```
    *Ensure `DATABASE_URL` and `REDIS_URL` match your local running instances.*

3.  **Database Setup**
    ```bash
    # Generate Prisma Client
    npm run prisma:generate

    # Push schema to database
    npx prisma db push

    # Seed database with 1M+ simulated records (Optional but recommended)
    npm run seed
    ```

4.  **Running the Server**
    ```bash
    # Development Mode (Hot Reload)
    npm run dev

    # Production Build & Start
    npm run build
    npm start
    ```
    > **Note:** Do not run `node src/server.ts` directly as Node.js cannot execute TypeScript files without compilation. Use `npm run dev` (uses `ts-node`/`nodemon`) or build first.

## 🏗️ Architecture Overview

The application follows a **Layered Architecture** to ensure separation of concerns:

-   **Controllers** (`src/controllers`): Handle HTTP requests, input validation, and send responses.
-   **Services** (`src/services`): Contain business logic, integrate with external APIs, and interact with Redis/Databases.
-   **Data Access**: Uses **Prisma ORM** for type-safe database interactions.
-   **Middleware** (`src/middleware`): Handles cross-cutting concerns like Rate Limiting, Error Handling, and Logging.

## ⚡ Caching Strategy

Redis is used extensively to reduce database load and improve response times:

1.  **Product Listings (Look-aside Cache)**
    -   **What**: Results of `GET /products` queries.
    -   **Key**: Hashed based on query parameters (search, sort, filters).
    -   **TTL**: 60 seconds (Short TTL balances freshness vs performance).
    -   **Benefit**: Offloads expensive queries on the 1M+ row dataset.

2.  **OAuth Tokens (Read-through)**
    -   **What**: External API Access Tokens.
    -   **Key**: `oauth:token`.
    -   **Logic**: Fetched once, cached until expiry. Concurrent requests wait for the single fetch to complete (Request Coalescing).

3.  **Webhook Idempotency**
    -   **What**: Extrernal API Event IDs.
    -   **Key**: Redis Set `webhook:processed_ids`.
    -   **Logic**: Prevents processing duplicate webhooks by checking existence in the set.

## 🚀 Performance Optimizations

1.  **Cursor-based Pagination**:
    -   Uses `id` as a cursor instead of `OFFSET/LIMIT`.
    -   **Why**: `OFFSET` becomes extremely slow with large datasets (e.g., page 50,000). Cursor seeking is O(1) or O(log n) depending on indexes.

2.  **Database Indexing**:
    -   Compound and single-column indexes on `price`, `category`, and `createdAt`.
    -   `FULLTEXT` index on `name` and `description` for performant search.

3.  **Circuit Breaker**:
    -   Wraps external API interactions.
    -   Fails fast if the external service is down, preventing cascading failures and resource exhaustion.

4.  **Request Coalescing**:
    -   Resolves "Thundering Herd" problem for Auth tokens. Multiple parallel requests trigger only **one** network call.

5.  **Compression & Security**:
    -   `compression` (Gzip) for smaller payloads.
    -   `helmet` for security headers.

## ⚖️ Trade-offs Made

1.  **Eventual Consistency**:
    -   Product search results are cached for 60s. Updates to products may not be visible immediately.
    -   *Decision*: Prioritized P95 read performance over strict real-time consistency.

2.  **Cursor Pagination vs UX**:
    -   Cursor pagination makes "Jump to Page X" difficult to implement.
    -   *Decision*: Essential for "1 million+ records" requirement where standard pagination falls over.

3.  **Infrastructure Complexity**:
    -   Added Redis and background workers dependencies.
    -   *Decision*: Necessary to meet the reliability (retries/idempotency) and latency targets.
