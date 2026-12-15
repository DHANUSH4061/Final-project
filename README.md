# Escalation Management

A role-based case management API for reporting issues, working the support queue, and reviewing escalated cases. The Express API uses MongoDB with Mongoose.

## Project structure

```text
Escalation-Management/
├── backend/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── docs/
├── package.json
└── README.md
```

## Tech stack

| Area | Technologies |
| --- | --- |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Authentication | JSON Web Tokens and bcrypt |

## Roles and permissions

| Role | Capabilities |
| --- | --- |
| `REPORTER` | Create issues and view their own issues. |
| `HANDLER` | View non-escalated issues and move them to in-progress or resolved. |
| `ESCALATION_MANAGER` | Review escalated issues and resolve them. |

Handlers cannot update issues after they have been escalated. Registration accepts one of the three roles; restrict account creation to trusted users before exposing the app publicly.

## Escalation workflow

The backend checks unresolved issues that have not already been escalated. It first compares severity with `SEVERITY_THRESHOLD`; if that does not match, it checks whether the issue age exceeds `ESCALATION_MINUTES`. Severity takes precedence if both conditions are met.

Checks run during issue creation and issue list or status requests; there is no background scheduler. The manager queue only returns unresolved escalated issues, and handlers cannot update escalated issues.

## API endpoints

Protected endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create an account with a supported role. |
| `POST` | `/api/auth/login` | Public | Sign in and receive a JWT. |
| `POST` | `/api/issues` | `REPORTER` | Create an issue. |
| `GET` | `/api/issues/my` | `REPORTER` | List the reporter's own issues. |
| `GET` | `/api/issues/open` | `HANDLER` | List unresolved, non-escalated issues. |
| `PATCH` | `/api/issues/:id/status` | `HANDLER` | Set an issue to `IN_PROGRESS` or `RESOLVED`. |
| `GET` | `/api/issues/escalated` | `ESCALATION_MANAGER` | List unresolved escalated issues. |
| `PATCH` | `/api/issues/:id/resolve` | `ESCALATION_MANAGER` | Resolve an escalated issue. |

## Database collections

Mongoose stores application data in the `users` and `issues` collections.

| Collection | Fields |
| --- | --- |
| `users` | `name`, unique `email`, bcrypt-hashed `password`, and `role` (`REPORTER`, `HANDLER`, or `ESCALATION_MANAGER`). |
| `issues` | `title`, `description`, `severity` (1–5), `status`, `createdBy`, optional `assignedTo`, `escalated`, `escalatedAt`, `escalationReason`, and timestamps. |

## Run locally

### Requirements

- Node.js and npm
- A running MongoDB instance

### Install dependencies

From the project root:

```sh
npm install --prefix backend
```

### Configure environment

Copy `backend/.env.example` to `backend/.env`. Set `MONGO_URI` to your MongoDB connection string and replace `JWT_SECRET` with a long, private value.

### Start the API

From the project root:

```sh
npm run dev
```

The API listens on `http://localhost:5050` by default.

## Deploy to Render

Create or update a Render **Web Service** with these settings:

| Setting | Value |
| --- | --- |
| Root Directory | Leave blank (repository root) |
| Build Command | `yarn install` |
| Start Command | `yarn start` |

Set `MONGO_URI` to your MongoDB connection string and `JWT_SECRET` to a long, private value in the service's environment variables. Render provides `PORT` automatically.

The API binds to `PORT` before connecting to MongoDB and retries failed initial connections. Database-backed endpoints return `503` until MongoDB is available. `GET /health` returns `200` when the database is connected and `503` otherwise; use `/health` as Render's health-check path if you configure one. Confirm the Atlas cluster is running and its network access list allows Render's outbound IP ranges.

The service root (`/`) returns a JSON API overview; it is not a frontend. API routes are under `/api/auth` and `/api/issues`.

## Configuration

| Variable | Purpose | Example |
| --- | --- | --- |
| `PORT` | Backend HTTP port | `5050` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/conditional-escalation` |
| `JWT_SECRET` | Secret used to sign tokens | Set a private random value |
| `SEVERITY_THRESHOLD` | Severity at or above which an issue is escalated | `4` |
| `ESCALATION_MINUTES` | Unresolved issue age before timeout escalation | `2` |

Never commit `.env` files, database credentials, or JWT secrets.
