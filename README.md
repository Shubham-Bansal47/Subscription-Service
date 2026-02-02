# Subscription Management Service

A RESTful microservice for managing recurring subscriptions for treatment kits, generating orders, and performing basic inventory checks.

## Tech Stack

- **Runtime**: Node.js 14+ with Express
- **Database**: PostgreSQL 15 (via Docker)
- **Cache**: Redis 7 (via Docker, optional)
- **ORM**: Sequelize 6
- **Validation**: Joi with Celebrate
- **Date Handling**: Moment.js with timezone support
- **Cron Jobs**: node-cron for scheduled tasks
- **Rate Limiting**: express-rate-limit
- **Logging**: Winston with daily rotate files
- **Testing**: Jest with Supertest

## Project Structure

```
src/
├── controllers/
│   ├── subscription.controller.js
│   └── order.controller.js
├── services/
│   ├── subscription.service.js
│   ├── order.service.js
│   ├── cron.service.js
│   └── __tests__/
│       ├── subscription.service.test.js
│       └── order.service.test.js
├── models/
│   ├── subscription_customer.js
│   ├── subscription_product.js
│   ├── subscription.js
│   ├── subscription_order.js
│   ├── subscription_log.js
│   └── index.js
├── routes/
│   ├── subscription.route.js
│   ├── order.route.js
│   └── index.js
├── middlewares/
│   ├── error.js
│   ├── cache.js
│   └── rateLimit.js
├── validators/
│   └── subscription.validation.js
├── utils/
│   ├── APIError.js
│   ├── joi.js
│   ├── subscription-date-helper.js
│   └── __tests__/
│       └── subscription-date-helper.test.js
└── config/
    ├── config.js
    ├── express.js
    ├── logger.js
    ├── redis.js
    ├── sequelize.js
    └── vars.js

scripts/
├── sync-subscription-db.js
└── seed-subscription-service.js
```

## Database Schema

### Tables

1. **subscription_customers**
   - `id` (UUID, PK)
   - `name` (string, not null)
   - `email` (string, unique, not null)
   - `phone` (string, nullable)
   - `created_at`, `updated_at` (timestamps)

2. **subscription_products**
   - `id` (UUID, PK)
   - `name` (string, not null)
   - `price` (decimal, not null)
   - `inventory` (integer, not null)
   - `frequency_options` (string array)
   - `is_active` (boolean, default true)
   - `created_at`, `updated_at` (timestamps)

3. **subscriptions**
   - `id` (UUID, PK)
   - `customer_id` (UUID, FK)
   - `product_id` (UUID, FK)
   - `status` (enum: 'active', 'paused', 'canceled', 'auto_canceled')
   - `frequency` (enum: 'monthly', 'quarterly')
   - `next_billing_date` (date, not null)
   - `last_billing_date` (date, nullable)
   - `soft_deleted_at` (timestamp, nullable)
   - `created_at`, `updated_at` (timestamps)
   - Indexes: `customer_id`, `status`, `next_billing_date`

4. **subscription_orders**
   - `id` (UUID, PK)
   - `subscription_id` (UUID, FK)
   - `product_id` (UUID, FK)
   - `status` (enum: 'created', 'pending_stock', 'completed', 'canceled')
   - `amount` (decimal, not null)
   - `billing_cycle_start` (date)
   - `billing_cycle_end` (date)
   - `created_at`, `updated_at` (timestamps)
   - Index: `subscription_id`

5. **subscription_logs**
   - `id` (UUID, PK)
   - `subscription_id` (UUID, FK)
   - `action` (enum: 'create', 'pause', 'resume', 'cancel', 'modify', 'auto_cancel')
   - `previous_state` (JSONB)
   - `new_state` (JSONB)
   - `reason` (text, nullable)
   - `created_at` (timestamp)
   - Index: `subscription_id`

## Setup Instructions

### Prerequisites

- Node.js 14+ (or as per project requirements)
- Docker and Docker Compose
- PostgreSQL client (optional, for direct DB access)

### Environment Variables

Create a `.env` file in the project root. You can copy from `.env.example`:

```bash
cp .env.example .env
```

Required environment variables:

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

### Local Setup

1. **Start PostgreSQL and Redis via Docker:**
   ```bash
   docker-compose up -d
   ```
   
   This starts both PostgreSQL and Redis containers.

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Sync database schema:**
   ```bash
   npm run db:sync
   ```
   
   Note: This will create tables based on Sequelize models. For production, use proper migrations.

4. **Seed initial data:**
   ```bash
   npm run db:seed
   ```

5. **Start the development server:**
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:3010`

## API Endpoints

### Subscription Management

#### Create Subscription
```http
POST /api/subscriptions
Content-Type: application/json

{
  "customerId": "uuid",
  "productId": "uuid",
  "frequency": "monthly" | "quarterly"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "customer_id": "uuid",
    "product_id": "uuid",
    "status": "active",
    "frequency": "monthly",
    "next_billing_date": "2024-03-20",
    "last_billing_date": null
  }
}
```

#### Get Subscription by ID
```http
GET /api/subscriptions/:id
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "customer_id": "uuid",
    "product_id": "uuid",
    "status": "active",
    "frequency": "monthly",
    "next_billing_date": "2024-03-20",
    "customer": {
      "id": "uuid",
      "name": "John Doe",
      "email": "john@example.com"
    },
    "product": {
      "id": "uuid",
      "name": "Hair Care Kit - Basic",
      "price": "1499.00"
    }
  }
}
```

#### Get Subscriptions by Customer
```http
GET /api/subscriptions/customer/:customerId?status=active&page=1&limit=10
```

**Query Parameters:**
- `status` (optional): Filter by status ('active', 'paused', 'canceled', 'auto_canceled')
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 100)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "customer_id": "uuid",
      "product_id": "uuid",
      "status": "active",
      "frequency": "monthly"
    }
  ],
  "pagination": {
    "total": 10,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

#### Pause Subscription
```http
PATCH /api/subscriptions/:id/pause
Content-Type: application/json

{
  "reason": "Optional reason for pausing"
}
```

#### Resume Subscription
```http
PATCH /api/subscriptions/:id/resume
Content-Type: application/json

{
  "reason": "Optional reason for resuming"
}
```

#### Cancel Subscription
```http
PATCH /api/subscriptions/:id/cancel
Content-Type: application/json

{
  "reason": "Optional reason for canceling"
}
```

#### Modify Subscription
```http
PATCH /api/subscriptions/:id
Content-Type: application/json

{
  "productId": "uuid",  // Optional
  "frequency": "monthly" | "quarterly"  // Optional
}
```

**Note:** At least one field (productId or frequency) must be provided.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "customer_id": "uuid",
    "product_id": "uuid",
    "status": "active",
    "frequency": "monthly",
    "next_billing_date": "2024-03-20"
  }
}
```

#### Get Due Subscriptions
```http
GET /api/subscriptions/due?page=1&limit=10
```

Returns all active subscriptions where `next_billing_date` equals today. Used for auto-generation jobs.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "customer_id": "uuid",
      "product_id": "uuid",
      "status": "active",
      "frequency": "monthly",
      "next_billing_date": "2024-02-20"
    }
  ],
  "pagination": {
    "total": 5,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

#### Get Subscription Logs
```http
GET /api/subscriptions/:id/logs
```

Returns audit logs for the subscription, sorted by `created_at` descending.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "subscription_id": "uuid",
      "action": "create",
      "previous_state": null,
      "new_state": {
        "status": "active",
        "frequency": "monthly"
      },
      "reason": null,
      "created_at": "2024-02-20T10:00:00Z"
    }
  ]
}
```

### Order Management

#### Generate Order
```http
POST /api/subscriptions/:id/generate-order
```

Manually generates an order for the subscription. Business logic:
- Only active subscriptions can generate orders
- Prevents duplicate orders for the same billing cycle
- If inventory > 0: creates order, decrements inventory, updates billing dates
- If inventory <= 0: creates order with status "pending_stock", does not update billing dates

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "subscription_id": "uuid",
    "product_id": "uuid",
    "status": "created",
    "amount": "1499.00",
    "billing_cycle_start": "2024-02-20",
    "billing_cycle_end": "2024-03-20"
  }
}
```

#### Get Orders by Subscription
```http
GET /api/orders/subscription/:subscriptionId
```

Returns order history for the subscription, most recent first.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "subscription_id": "uuid",
      "product_id": "uuid",
      "status": "completed",
      "amount": "1499.00",
      "billing_cycle_start": "2024-01-20",
      "billing_cycle_end": "2024-02-20",
      "created_at": "2024-01-20T10:00:00Z"
    }
  ]
}
```
```http
GET /api/orders/subscription/:subscriptionId
```

## Business Rules

### Subscription Creation
- Validates customer exists
- Validates product exists and is active
- Validates frequency is allowed in product's `frequency_options`
- Validates product inventory > 0
- Sets `next_billing_date` based on frequency:
  - Monthly: today + 1 month
  - Quarterly: today + 3 months
- Creates audit log entry

### Order Generation
- Only active subscriptions can generate orders
- Prevents duplicate orders for current billing cycle
- Inventory check:
  - If inventory > 0: creates order, decrements inventory, updates `last_billing_date` and `next_billing_date`
  - If inventory <= 0: creates order with status "pending_stock", no inventory change, no date updates

### Pause/Resume
- **Pause**: Only active subscriptions can be paused. Does not change `next_billing_date`.
- **Resume**: Only paused subscriptions can be resumed. Recalculates `next_billing_date` from today based on frequency.

### Auto-Cancel
- Subscriptions paused for more than 90 days are automatically canceled
- Status set to "auto_canceled"
- `soft_deleted_at` set to current timestamp
- Audit log created with reason "Pause duration exceeded 90 days"

### Cancel
- Soft delete: sets status to "canceled" and `soft_deleted_at` to current timestamp
- Does not delete rows from database

### Modify
- Can change product and/or frequency
- Validates new product exists and is active
- Validates new frequency is allowed for the product
- Recalculates `next_billing_date` from today

### Audit Logging
- Every state change (create, pause, resume, cancel, modify, auto_cancel) creates a log entry
- Logs include `previous_state`, `new_state`, and optional `reason`

## Error Handling

All endpoints return consistent error responses:

```json
{
  "code": 400,
  "message": "Error message",
  "errors": []
}
```

Common HTTP status codes:
- `200`: Success
- `201`: Created
- `400`: Bad Request (validation errors)
- `404`: Not Found
- `409`: Conflict (e.g., duplicate order)
- `429`: Too Many Requests (rate limit exceeded)
- `500`: Internal Server Error

## Assumptions

1. **Billing Cycles**: Billing cycles are defined by `billing_cycle_start` and `billing_cycle_end` dates. When generating orders, we use `next_billing_date` as the reference point.

2. **Duplicate Order Prevention**: Orders are considered duplicates if they exist for the current billing cycle (where today falls between `billing_cycle_start` and `billing_cycle_end`).

3. **Date Calculations**: Month additions handle month boundaries correctly (e.g., Jan 31 + 1 month = Feb 28/29).

4. **Pause Duration**: Auto-cancel checks use `updated_at` as proxy for when subscription was paused. In production, consider adding a `paused_at` timestamp field.

5. **Inventory Management**: Inventory is decremented atomically when orders are generated with sufficient stock.

## Seed Data

The seed script creates:
- 3 sample customers
- 3 products:
  - Hair Care Kit - Basic (₹1499, 100 in stock, monthly/quarterly)
  - Hair Care Kit - Advanced (₹2499, 50 in stock, monthly/quarterly)
  - Scalp Treatment Pack (₹999, 200 in stock, monthly only)
- 2 sample subscriptions
- 1 sample order

## Running Tests

### Unit Tests

Run the test suite:
```bash
npm test              # Run all tests
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Run tests with coverage report
```

Test files are located in:
- `src/services/__tests__/subscription.service.test.js`
- `src/services/__tests__/order.service.test.js`
- `src/utils/__tests__/subscription-date-helper.test.js`

### Manual Testing Examples

1. **Create a subscription:**
   ```bash
   curl -X POST http://localhost:3010/api/subscriptions \
     -H "Content-Type: application/json" \
     -d '{
       "customerId": "<customer-uuid>",
       "productId": "<product-uuid>",
       "frequency": "monthly"
     }'
   ```

2. **Generate an order:**
   ```bash
   curl -X POST http://localhost:3010/api/subscriptions/<subscription-id>/generate-order
   ```

3. **Pause a subscription:**
   ```bash
   curl -X PATCH http://localhost:3010/api/subscriptions/<subscription-id>/pause \
     -H "Content-Type: application/json" \
     -d '{"reason": "Temporary pause"}'
   ```

## Features Implemented

### ✅ Redis Caching
- GET endpoints are cached for 5 minutes
- Cache is automatically invalidated on subscription modifications (create, pause, resume, cancel, modify)
- Cache keys are pattern-based for efficient invalidation
- Gracefully handles Redis connection failures (falls back to no caching)

### ✅ Background Jobs (Cron)
- **Daily Order Generation**: Runs daily at 2:00 AM
  - Fetches all subscriptions due today (status='active', next_billing_date=today)
  - Generates orders for each subscription
  - Handles errors gracefully and logs all operations
- **Auto-Cancel**: Runs daily at 3:00 AM
  - Finds subscriptions paused for more than 90 days
  - Automatically cancels them with status='auto_canceled'
  - Creates audit logs for each cancellation

### ✅ Rate Limiting
- **General API Limiter**: 100 requests per 2 minutes per IP (for POST/PATCH/DELETE)
- **Subscription Limiter**: 20 subscription operations per hour per IP (for create/modify/pause/resume/cancel)
- Returns HTTP 429 (Too Many Requests) when limit exceeded
- Includes rate limit headers in responses

### ✅ Unit Tests
- Test coverage for subscription service:
  - Subscription creation with valid/invalid data
  - Frequency validation
  - Inventory checks
  - Pause/resume logic
- Test coverage for order service:
  - Order generation with sufficient/insufficient inventory
  - Duplicate order prevention
  - Status validation
- Test coverage for date utilities:
  - Month calculations
  - Date formatting
  - 90-day pause check
  - Billing date calculations

Run tests with:
```bash
npm test              # Run all tests
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Run tests with coverage report
```

## Notes

- The service follows clean architecture principles with separation of concerns
- All timestamps use the timezone configured in `src/config/config.js` (Asia/Calcutta)
- Error handling uses centralized error handling middleware
- All routes are prefixed with `/api`
- Redis caching is optional - service works without Redis (caching disabled)
- Cron jobs run automatically when the server starts
- Rate limiting protects against abuse while allowing normal usage
- Unit tests use Jest with mocked Sequelize models for isolation
