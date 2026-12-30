# Advocate Case Manager

Next.js application with MongoDB-backed authentication and practice workspace records.

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and set:
   - `MONGODB_URI` to your MongoDB Atlas connection string for the `advocate-lawyer` database. URL-encode special characters in the username/password.
   - `AUTH_SECRET` to a random secret of at least 32 bytes. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
   - `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` of at least 12 characters for the first administrator.

   In PowerShell:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   Replace the URI username/password placeholders with the MongoDB database user's credentials. Do not commit `.env.local`.

3. Create the first administrator and MongoDB indexes:

   ```bash
   npm run seed:admin
   ```

4. Start the app:

   ```bash
   npm run dev
   ```

The application uses the `advocate-lawyer` database in MongoDB Atlas in both local and production environments. Set production secrets through the hosting provider's environment configuration; never commit `.env.local`.

To seed the production administrator, set `NODE_ENV=production` and the required environment variables in the production environment, then run `node scripts/seed-admin.mjs` there. The seed command refuses to overwrite an existing account.

## Workspace APIs

All API routes require a valid sign-in session, except login and logout:

- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET` and `POST /api/cases`, `/api/clients`, `/api/hearings`, `/api/calendar`, `/api/reports`, `/api/settings`, `/api/users`
- `GET`, `PATCH`, and `DELETE /api/{resource}/{id}`

Records are scoped to the signed-in practice. The user role identifies the job title; the access level controls authority. Admin access grants full workspace and user-management access. Associate access is controlled by menu-specific view/add/edit/delete permissions, and associates can edit or delete only their own records. Administrators can review the latest user and workspace changes in the Users activity history. Audit events record the actor, action, resource, record summary, changed field names, and time; they do not store password values. User passwords are hashed with bcrypt; sessions use an HTTP-only, same-site cookie.

## Checks

```bash
npm run lint
npm run build
```
