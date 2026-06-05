# Task Manager — Expo (React Native)

Mobile version of the web Task Manager. Uses the same Supabase project.

## Quick Start

```bash
cd expo-app
npm install
npx expo start
```

Open in **Expo Go** (iOS/Android) or press `i` / `a` for simulators.

## Migration Plan

### Phase 1: Database Setup (Supabase SQL Editor)
Run these in order:
1. `db/0001_tasks.sql` — Base tasks table (already done)
2. `db/0002_full_schema.sql` — User roles, notifications, task lifecycle, RLS
3. `db/0003_enhancements.sql` — Verification codes, completed_at, admin views

### Phase 2: Environment
```bash
cp .env.example .env
```
Edit `.env` with your values. The default Supabase project is already configured.

### Phase 3: Supabase Edge Function
Deploy the email sending function:
```bash
npx supabase functions deploy send-email --project-ref fdmahmzuyvtbwukjjsjf
```

Set SMTP secrets:
```bash
npx supabase secrets set SMTP_HOST=smtp.gmail.com
npx supabase secrets set SMTP_PORT=587
npx supabase secrets set SMTP_USER=varshanr45@gmail.com
npx supabase secrets set SMTP_PASSWORD=afaq ahrd knes svf
npx supabase secrets set SMTP_FROM=varshanr45@gmail.com
```

### Phase 4: Auth Configuration
In Supabase Dashboard → Authentication → URL Configuration:
- Site URL: `taskmanager://`
- Redirect URLs: `taskmanager://verify`

### Phase 5: Install & Run
```bash
npm install
npx expo start
```

## Architecture

| Layer | Technology |
|-------|-----------|
| Framework | Expo React Native 0.74 |
| Routing | Expo Router 3.5 (file-based) |
| Auth | Supabase Auth + Custom SMTP OTP |
| Database | PostgreSQL (Supabase) |
| State | TanStack Query (React Query) |
| Error Tracking | Sentry React Native |
| Notifications | Supabase Realtime + Email |
| Icons | lucide-react-native |

## Key Features

### Authentication Flow
1. Register → Full Name, Email, Password, Confirm Password
2. Custom 6-digit OTP sent via SMTP
3. OTP stored in `verification_codes` table (5-min expiry)
4. Verify → redirect to app
5. Welcome email sent on successful verification

### Authorization (RBAC)
- **Guest**: Login/Register only
- **User**: CRUD own tasks, view own notifications
- **Admin**: Dashboard, view all users, manage roles, view all tasks

### Task Lifecycle
```
Draft → Todo → In Progress → Review → Completed → Archived
```
With frontend + backend validation. `completed_at` tracked automatically.

### Notifications
- In-app via Supabase Realtime
- Email via SMTP Edge Function
- Types: task_created, task_updated, task_completed, task_deleted, welcome

### Error Handling
- Custom error classes: AuthenticationError, VerificationCodeError, OTPExpiredError, EmailDeliveryError, DuplicateTaskError, TaskLifecycleError
- All errors sent to Sentry with user context, screen name, timestamp

## Database Tables

- `tasks` — id, user_id, title, description, status (enum), completed, completed_at, created_at, updated_at
- `user_roles` — id, user_id, role (enum: admin/moderator/user)
- `notifications` — id, user_id, task_id, title, message, type, read, email_sent, created_at
- `verification_codes` — id, user_id, code, type, expires_at, created_at
- `all_users` — View (auth.users + user_roles + task count)

## Folder Structure

```
expo-app/
├── app/
│   ├── _layout.tsx          # Root layout + splash
│   ├── index.tsx            # Splash redirect
│   ├── splash.tsx           # Splash screen
│   ├── (auth)/
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── verify.tsx
│   ├── (app)/
│   │   ├── _layout.tsx      # Tab navigator
│   │   ├── index.tsx        # Task list
│   │   ├── notifications.tsx
│   │   ├── profile.tsx
│   │   └── task/
│   │       ├── new.tsx
│   │       └── [id].tsx
│   └── (admin)/
│       ├── _layout.tsx
│       ├── index.tsx        # Dashboard
│       └── users.tsx        # User management
├── lib/
│   ├── admin.ts             # Admin API
│   ├── auth.ts              # Auth + custom OTP
│   ├── email.ts             # Email templates + send
│   ├── errors.ts            # Custom error classes
│   ├── notifications.ts     # Notification service
│   ├── sentry.ts            # Sentry integration
│   ├── supabase.ts          # Client + types
│   └── tasks.ts             # Task CRUD + lifecycle
├── db/
│   ├── 0001_tasks.sql
│   ├── 0002_full_schema.sql
│   └── 0003_enhancements.sql
├── supabase/functions/
│   └── send-email/
│       └── index.ts
└── app.json
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| EXPO_PUBLIC_SUPABASE_URL | Yes | Supabase project URL |
| EXPO_PUBLIC_SUPABASE_ANON_KEY | Yes | Supabase anon key |
| EXPO_PUBLIC_SENTRY_DSN | No | Sentry DSN for error tracking |

## Sentry

Sentry is configured in `lib/sentry.ts` with:
- Auto session tracking
- User context enrichment
- Custom error tagging (error_type, screen name)
- Traces sample rate: 0.2

## Making an Admin User

Run this in Supabase SQL editor:
```sql
insert into public.user_roles (user_id, role)
values ('<USER_UUID>', 'admin')
on conflict (user_id, role) do nothing;
```
