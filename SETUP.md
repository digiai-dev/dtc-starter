# Medusa Local Setup Guide

This guide will help you set up your Medusa application locally with database, admin user, and running server.

## Prerequisites

- Node.js v20+
- PostgreSQL installed (via Homebrew on macOS)
- Git

## Step-by-Step Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Start PostgreSQL Database

Check if PostgreSQL is running:
```bash
pg_isready
```

If not running, start it:
```bash
brew services start postgresql@14
```

Verify it's running:
```bash
pg_isready
# Should output: /tmp:5432 - accepting connections
```

### 3. Create Database

```bash
createdb medusa-v2
```

### 4. Configure Environment Variables

Create `.env` file from template:
```bash
cp .env.template .env
```

Edit `.env` and set the `DATABASE_URL`:
```bash
DATABASE_URL=postgres://YOUR_USERNAME@localhost:5432/medusa-v2
```

Replace `YOUR_USERNAME` with your system username (run `whoami` to find it).

For example:
```bash
DATABASE_URL=postgres://mos@localhost:5432/medusa-v2
```

### 5. Run Database Migrations

```bash
npx medusa db:migrate
```

This will:
- Create all necessary database tables
- Set up Medusa modules (product, cart, order, user, payment, etc.)
- Create links between modules

### 6. Create Admin User

```bash
npx medusa user --email your-email@example.com --password your-password
```

Example:
```bash
npx medusa user --email admin@example.com --password supersecret
```

**Important:** Remember these credentials - you'll need them to log into the admin dashboard.

### 7. (Optional) Seed Sample Data

If you want to populate your store with sample products and data:
```bash
npm run seed
```

### 8. Start Medusa Server

```bash
npm run dev
```

The server will start on:
- **Backend API**: `http://localhost:9000`
- **Admin Dashboard**: `http://localhost:9000/app`

### 9. Access Admin Dashboard

1. Open your browser and go to: `http://localhost:9000/app`
2. Log in with the credentials you created in Step 6

## Troubleshooting

### Database Connection Failed

If you see `ECONNREFUSED` errors:
1. Check PostgreSQL is running: `pg_isready`
2. Start PostgreSQL: `brew services start postgresql@14`
3. Verify database exists: `psql -l | grep medusa-v2`

### User Already Exists

If you get "User already exists" error:
- You've already created a user with that email
- Use a different email or delete the existing user from the database

### Cannot Create Database

If `createdb` fails:
- Make sure PostgreSQL is running
- Check you have permission to create databases
- Try: `psql postgres` then `CREATE DATABASE "medusa-v2";`

## Quick Start (After Initial Setup)

For subsequent runs, you only need:

1. **Start PostgreSQL** (if not running):
   ```bash
   brew services start postgresql@14
   ```

2. **Start Medusa**:
   ```bash
   npm run dev
   ```

## Important Files

- `.env` - Environment configuration (contains DATABASE_URL)
- `medusa-config.ts` - Medusa application configuration
- `package.json` - Dependencies and scripts

## Useful Commands

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run seed` - Seed sample data
- `npx medusa user --email EMAIL --password PASSWORD` - Create admin user
- `npx medusa db:migrate` - Run database migrations

## Next Steps

After setting up the backend, you may want to:
1. Set up the Next.js Storefront (separate installation)
2. Configure payment providers
3. Set up regions and currencies
4. Add products through the admin dashboard
