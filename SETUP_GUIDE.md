# Izarseg CRM Backend - Setup Guide

Complete setup and deployment guide for the Izarseg CRM backend.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** 18+ and **npm** 9+
- **PostgreSQL** 14+ (running and accessible)
- **Redis** 6+ (running and accessible)
- **Git** (optional, for version control)

## Step 1: Environment Configuration

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Edit `.env` and configure your environment variables:

```env
# Database - Update with your PostgreSQL credentials
DATABASE_URL="postgresql://user:password@localhost:5432/izarseg_crm?schema=public"

# Application
NODE_ENV=development
PORT=3000

# JWT - Change this secret in production!
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRATION=7d

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# n8n Integration (configure after setting up n8n)
N8N_WEBHOOK_URL=http://localhost:5678/webhook

# WhatsApp Provider (configure with your provider)
WHATSAPP_PROVIDER_URL=
WHATSAPP_API_KEY=

# File Storage (S3/MinIO - optional)
S3_ENDPOINT=
S3_BUCKET=izarseg-documents
S3_ACCESS_KEY=
S3_SECRET_KEY=
S3_REGION=us-east-1
```

## Step 2: Database Setup

1. Create the PostgreSQL database:
```bash
createdb izarseg_crm
# Or using psql:
# psql -U postgres -c "CREATE DATABASE izarseg_crm;"
```

2. Run database migrations:
```bash
npm run prisma:migrate
```

This will create all the necessary tables based on the Prisma schema.

3. (Optional) Seed initial data:
```bash
npm run prisma:seed
```

## Step 3: Install Dependencies

If you haven't already, install the project dependencies:

```bash
npm install
```

## Step 4: Generate Prisma Client

Generate the Prisma Client:

```bash
npm run prisma:generate
```

## Step 5: Build the Project

Build the TypeScript project:

```bash
npm run build
```

## Step 6: Start the Server

### Development Mode

Start the server in development mode with hot-reload:

```bash
npm run start:dev
```

The API will be available at `http://localhost:3000/api`

### Production Mode

For production, first build the project and then start it:

```bash
npm run build
npm run start:prod
```

## Step 7: Verify Installation

Test the API by accessing the health check endpoint:

```bash
curl http://localhost:3000/api
```

You should receive:
```json
{
  "status": "ok",
  "message": "Izarseg CRM API is running",
  "timestamp": "2024-..."
}
```

## Step 8: Create Your First Admin User

Register an admin user via the API:

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "nome": "Admin User",
    "email": "admin@izarseg.com",
    "senha": "admin123",
    "role": "ADMIN"
  }'
```

You'll receive an access token that you can use for authenticated requests.

## Step 9: Set Up Background Jobs

The system includes two automatic background jobs:

1. **Alert Generation Job** - Runs daily at 6 AM
   - Generates expiration alerts for contracts and installments
   - Can be manually triggered: `POST /api/alertas/generate`

2. **Alert Dispatch Job** - Runs hourly
   - Dispatches scheduled alerts to n8n
   - Can be manually triggered: `POST /api/alertas/dispatch`

These jobs are automatically scheduled when the server starts.

## Step 10: Configure n8n (Optional)

If you want to use the WhatsApp integration:

1. Install and set up n8n:
```bash
npm install -g n8n
n8n start
```

2. Create two workflows in n8n:

### Workflow 1: Alert Expiration (Outbound)
- Webhook: `/webhook/alert-expiration`
- Receives alert data from CRM
- Uses AI to generate message
- Sends via WhatsApp provider
- Calls back to CRM with result

### Workflow 2: WhatsApp Inbound
- Webhook: `/webhook/whatsapp-inbound`
- Receives incoming WhatsApp messages
- Classifies intent using AI
- Calls CRM to log message

3. Update `.env` with your n8n webhook URL:
```env
N8N_WEBHOOK_URL=http://localhost:5678/webhook
```

## Database Management

### View Database with Prisma Studio

Launch Prisma Studio to view and edit data:

```bash
npm run prisma:studio
```

This will open a web interface at `http://localhost:5555`

### Create a New Migration

If you make changes to `prisma/schema.prisma`:

```bash
npm run prisma:migrate
```

### Reset Database (Development Only!)

To completely reset the database:

```bash
npx prisma migrate reset
```

**Warning**: This will delete all data!

## Troubleshooting

### Database Connection Issues

If you can't connect to PostgreSQL:

1. Verify PostgreSQL is running:
```bash
pg_isready
```

2. Check your DATABASE_URL in `.env`

3. Test connection manually:
```bash
psql "postgresql://user:password@localhost:5432/izarseg_crm"
```

### Redis Connection Issues

If Redis is not connecting:

1. Verify Redis is running:
```bash
redis-cli ping
```

Should return `PONG`.

2. Check Redis configuration in `.env`

### Port Already in Use

If port 3000 is already in use, change it in `.env`:

```env
PORT=3001
```

### TypeScript Compilation Errors

If you encounter TypeScript errors:

1. Regenerate Prisma Client:
```bash
npm run prisma:generate
```

2. Clean and rebuild:
```bash
rm -rf dist node_modules
npm install
npm run build
```

## Production Deployment

### Environment Variables

Ensure all production environment variables are properly set:

- Change `JWT_SECRET` to a strong, random secret
- Set `NODE_ENV=production`
- Use production database credentials
- Configure Redis with password if available
- Set up proper CORS origins

### Process Manager

Use PM2 to manage the Node.js process:

```bash
npm install -g pm2
pm2 start dist/main.js --name izarseg-crm
pm2 save
pm2 startup
```

### Reverse Proxy

Set up NGINX as a reverse proxy:

```nginx
server {
    listen 80;
    server_name api.izarseg.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Database Migrations

In production, use deploy migrations instead of dev migrations:

```bash
npm run prisma:migrate:deploy
```

## Monitoring

### Health Check

Monitor the API health:

```bash
curl http://localhost:3000/api
```

### Database Health

Check database connection:

```bash
npx prisma db pull
```

### Logs

Application logs are output to console. In production, redirect to files:

```bash
pm2 logs izarseg-crm
```

## Security Checklist

- [ ] Change JWT_SECRET to a strong random value
- [ ] Enable CORS only for trusted origins
- [ ] Use HTTPS in production
- [ ] Secure PostgreSQL with strong password
- [ ] Secure Redis with password/firewall
- [ ] Set up rate limiting
- [ ] Regular database backups
- [ ] Update dependencies regularly
- [ ] Enable PostgreSQL SSL if available
- [ ] Use environment-specific .env files

## Backup and Recovery

### Database Backup

```bash
pg_dump izarseg_crm > backup_$(date +%Y%m%d).sql
```

### Database Restore

```bash
psql izarseg_crm < backup_20240101.sql
```

### Redis Backup

Redis automatically saves to `dump.rdb`. Copy this file for backups.

## Support

For issues or questions:

1. Check the API_GUIDE.md for API documentation
2. Review logs: `pm2 logs izarseg-crm` (if using PM2)
3. Check database connectivity
4. Verify all environment variables are set

## Next Steps

1. Review the [API Guide](./API_GUIDE.md) for complete API documentation
2. Set up n8n workflows for WhatsApp integration
3. Configure file storage (S3/MinIO) for document uploads
4. Customize alert generation rules in `src/modules/alertas/services/`
5. Set up monitoring and alerting for production
