# Quick Setup Guide

## Prerequisites Check

1. Ensure Node.js is installed (14+)
2. Choose a database option:
   - Docker (recommended)
   - Local PostgreSQL + Redis (Docker not required)
3. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

## Step-by-Step Setup

### Option A: Docker (recommended)

1. Start PostgreSQL and Redis:
   ```bash
   docker-compose up -d
   ```

2. Wait a few seconds for the databases to be ready. You can check with:
   ```bash
   docker ps
   ```

   You should see both `subscription_service_db` (PostgreSQL) and `subscription_service_redis` (Redis) containers running.

3. Install dependencies:
   ```bash
   npm install
   ```

4. Configure Environment Variables

### Option B: No Docker (local services)

1. Install PostgreSQL and Redis (examples):
   ```bash
   # macOS (Homebrew)
   brew install postgresql@15 redis
   brew services start postgresql@15
   brew services start redis
   ```

   ```bash
   # Ubuntu/Debian
   sudo apt-get update
   sudo apt-get install -y postgresql redis-server
   sudo systemctl enable --now postgresql redis-server
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure Environment Variables

### Configure Environment Variables (both options)

Edit `.env` file with your configuration (or use defaults from `.env.example`):

```env
# Application Configuration
NODE_ENV=dev
PORT=3010

# Database Configuration
DATABASE_HOST_URL=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=postgres
DATABASE_NAME=subscription_service

# Redis Configuration (optional - service works without Redis)
REDIS_URI=redis://localhost:6379
```

### 4. Sync Database Schema

This creates all the tables based on Sequelize models:

```bash
npm run db:sync
```

**Note:** For a fresh start (drops existing tables), set `FORCE_SYNC=true`:
```bash
FORCE_SYNC=true npm run db:sync
```

### 5. Seed Initial Data

This populates the database with sample customers, products, subscriptions, and orders:

```bash
npm run db:seed
```

### 6. Start the Server

```bash
npm run dev
```

The API will be available at `http://localhost:3010`

### 7. Test the API

Check if the service is running:
```bash
curl http://localhost:3010/api/status
```

Expected response: `OK`

## Full Command List (Docker and Non-Docker)

### Docker Commands

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# Check running containers
docker ps

# View logs
docker logs subscription_service_db
docker logs subscription_service_redis
```

### Non-Docker Commands (local services)

```bash
# macOS (Homebrew)
brew install postgresql@15 redis
brew services start postgresql@15
brew services start redis
```

```bash
# Ubuntu/Debian
sudo apt-get update
sudo apt-get install -y postgresql redis-server
sudo systemctl enable --now postgresql redis-server
```

### Project Scripts (npm)

```bash
# Install dependencies
npm install

# Sync database schema
npm run db:sync

# Force sync (drops and recreates tables)
FORCE_SYNC=true npm run db:sync

# Seed data
npm run db:seed

# Start dev server
npm run dev

# Start production server
npm start

# Run tests
npm test
npm run test:watch
npm run test:coverage
```

## Curl Commands (All Endpoints, In Order)

Set a base URL and reuse it:

```bash
BASE_URL=http://localhost:3010
```

1. Status check:
```bash
curl -X GET "$BASE_URL/api/status"
```

2. Create subscription (replace IDs with valid UUIDs):
```bash
curl -X POST "$BASE_URL/api/subscriptions" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "<customer-id>",
    "productId": "<product-id>",
    "frequency": "monthly"
  }'
```

3. Get subscription by ID:
```bash
curl -X GET "$BASE_URL/api/subscriptions/<subscription-id>"
```

4. Get subscriptions by customer:
```bash
curl -X GET "$BASE_URL/api/subscriptions/customer/<customer-id>?status=active&page=1&limit=10"
```

5. Modify subscription (productId and/or frequency):
```bash
curl -X PATCH "$BASE_URL/api/subscriptions/<subscription-id>" \
  -H "Content-Type: application/json" \
  -d '{
    "frequency": "quarterly"
  }'
```

6. Pause subscription:
```bash
curl -X PATCH "$BASE_URL/api/subscriptions/<subscription-id>/pause" \
  -H "Content-Type: application/json" \
  -d '{"reason": "Temporary pause"}'
```

7. Resume subscription:
```bash
curl -X PATCH "$BASE_URL/api/subscriptions/<subscription-id>/resume" \
  -H "Content-Type: application/json" \
  -d '{"reason": "Resuming service"}'
```

8. Generate order:
```bash
curl -X POST "$BASE_URL/api/subscriptions/<subscription-id>/generate-order"
```

9. Get orders by subscription:
```bash
curl -X GET "$BASE_URL/api/orders/subscription/<subscription-id>"
```

10. Get due subscriptions:
```bash
curl -X GET "$BASE_URL/api/subscriptions/due?page=1&limit=10"
```

11. Get subscription logs:
```bash
curl -X GET "$BASE_URL/api/subscriptions/<subscription-id>/logs"
```

12. Cancel subscription:
```bash
curl -X PATCH "$BASE_URL/api/subscriptions/<subscription-id>/cancel" \
  -H "Content-Type: application/json" \
  -d '{"reason": "Canceling service"}'
```

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## Troubleshooting

### Database Connection Issues

If you get connection errors:
1. Verify Docker containers are running: `docker ps`
2. Check database logs: `docker logs subscription_service_db`
3. Check Redis logs: `docker logs subscription_service_redis`
4. Verify `.env` has correct database credentials:
   - `DATABASE_HOST_URL=localhost`
   - `DATABASE_PORT=5432`
   - `DATABASE_USERNAME=postgres`
   - `DATABASE_PASSWORD=postgres`
   - `DATABASE_NAME=subscription_service`

### Redis Connection Issues

If Redis is not available:
- The service will continue to work but caching will be disabled
- Check Redis logs: `docker logs subscription_service_redis`
- Verify `REDIS_URI=redis://localhost:6379` in `.env`
- To disable Redis, simply don't set `REDIS_URI` or set it to empty string

### Port Already in Use

If port 5432 (PostgreSQL) or 6379 (Redis) is already in use:
1. Change the ports in `docker-compose.yml`
2. Update corresponding environment variables in `.env`

If port 3010 (application) is already in use:
1. Change `PORT` in `.env` file
2. Restart the server

### Models Not Found

If you get "Model not found" errors:
1. Ensure all model files are in `src/models/`
2. Models are auto-loaded by `src/models/index.js`
3. Restart the server after adding new models

### Cron Jobs Not Running

Cron jobs start automatically when the server starts. To verify:
1. Check server logs for "All cron jobs initialized"
2. Cron jobs run at:
   - 2:00 AM daily: Order generation
   - 3:00 AM daily: Auto-cancel paused subscriptions

### Rate Limiting Issues

If you're getting 429 (Too Many Requests) errors:
- General API: 100 requests per 2 minutes per IP
- Subscription operations: 20 operations per hour per IP
- Wait for the rate limit window to reset or adjust limits in `src/middlewares/rateLimit.js`

## Next Steps

1. Review the API documentation in `SUBSCRIPTION_SERVICE_README.md` or `README.md`
2. Test the endpoints using the examples provided
3. Run unit tests: `npm test`
4. For production:
   - Set up proper Sequelize migrations instead of sync
   - Configure production database credentials
   - Set up proper Redis cluster if needed
   - Configure proper logging and monitoring
   - Review and adjust rate limiting thresholds

## Quick Commands Reference

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker logs subscription_service_db
docker logs subscription_service_redis

# Reset database (WARNING: deletes all data)
FORCE_SYNC=true npm run db:sync
npm run db:seed

# Run tests
npm test

# Start development server
npm run dev

# Start production server
npm start
```
