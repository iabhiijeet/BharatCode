# BharatCode

A LeetCode-style coding practice platform with a React UI and an Express API
that uses a **self-hosted Judge0** worker to run and grade submissions.

---

## Features

- JWT (httpOnly cookie) authentication; admins are bootstrapped with `ADMIN_EMAILS`
- Problem CRUD (admin-only for writes) with reference-solution verification via Judge0
- `POST /run` to execute sample test cases without saving a submission
- `POST /submission` to grade against hidden test cases and persist the verdict
- Submission history and per-testcase results
- React UI: auth, searchable problem list, code editor, run/submit results, admin problem builder
- PostgreSQL via Prisma; Judge0 runs in Docker alongside its own Postgres + Redis

---

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 7, Tailwind 4, CodeMirror 6 |
| Backend | Node.js, Express 5, JavaScript (ESM) |
| Database | PostgreSQL + Prisma 7 (`@prisma/adapter-pg`) |
| Auth | JWT in httpOnly cookie, bcrypt |
| Execution | Judge0 CE, self-hosted with Docker Compose |

---

## Setup

### 1. Start Judge0

```bash
docker compose up -d
```

The compose file uses `mrkushalsm/judge0:cgv2` because the official
`judge0/judge0:latest` image requires cgroup v1 and returns `INTERNAL_ERROR` on
modern cgroup v2 hosts (Ubuntu 22.04+, WSL2, Docker Desktop). On a host booted
with cgroup v1 you can switch both `image:` lines back to `judge0/judge0:latest`.
Running untrusted code needs a privileged container — only use this on a
machine you control.

Judge0 is then available at `http://localhost:2358` (change credentials in
`judge0.conf` if you expose it beyond localhost). Verify with:

```bash
curl http://localhost:2358/system_info
```

### 2. Configure and start the API

You need a separate PostgreSQL database for the app (not Judge0's database).
Node.js 22.18+ is required (the generated Prisma client uses native TypeScript support).

```bash
cd backend
cp .env.sample .env       # then edit DATABASE_URL, JWT_SECRET, ADMIN_EMAILS
npm install
npx prisma migrate deploy
npx prisma generate
npm run dev
```

The API runs on `http://localhost:5000`.

### 3. Start the UI

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` to port 5000, so the auth
cookie stays same-origin. Use `npm run build` for a production bundle.

---

## Project structure

```text
bharatcode/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # User, Problem, Submission
│   │   └── migrations/
│   └── src/
│       ├── controllers/         # auth, problem, submission
│       ├── libs/                # db client, judge0 client
│       ├── middlewares/         # auth, admin check
│       ├── routes/
│       ├── utils/validate.js
│       └── index.js
├── client/
│   ├── src/
│   │   ├── components/          # layout, guards, editor, result panel
│   │   ├── context/             # auth session
│   │   ├── lib/                 # API client, types, languages, helpers
│   │   └── pages/               # auth, problems, submissions, admin form
│   └── vite.config.ts           # dev proxy to backend
├── docker-compose.yml           # Judge0 server + workers + db + redis
├── judge0.conf                  # Judge0 env config
└── README.md
```

---

## API

All `/problem` and `/submission` routes require the `jwt` cookie.

### Auth

| Method | Route | Description |
| --- | --- | --- |
| POST | `/api/v1/auth/register` | `{ name, email, password }` |
| POST | `/api/v1/auth/login` | `{ email, password }` |
| POST | `/api/v1/auth/logout` | Clears the cookie |
| GET | `/api/v1/auth/check` | Current user from cookie |
| GET | `/api/v1/auth/me` | Same as `/check` |

### Problems

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/v1/problem/all-problems` | List problems; `?difficulty=EASY&search=two&page=1&limit=20` |
| GET | `/api/v1/problem/problem/:id` | Problem details (hidden test cases/solutions are omitted) |
| POST | `/api/v1/problem/create-problem` | Admin only; validates every reference solution through Judge0 |
| PUT | `/api/v1/problem/update-problem/:id` | Admin only; revalidates when test cases/solutions change |
| DELETE | `/api/v1/problem/delete-problem/:id` | Admin only |

Create/update body:

```json
{
  "title": "Two Sum",
  "description": "...",
  "difficulty": "EASY",
  "tags": ["arrays", "hash table"],
  "examples": [{ "input": "nums = [2,7,11,15], target = 9", "output": "[0,1]" }],
  "constraints": "2 <= nums.length <= 10^4",
  "codeSnippets": { "PYTHON": "def twoSum(nums, target):\n    pass", "CPP": "..." },
  "testCases": [{ "input": "4\n2 7 11 15\n9", "output": "0 1" }],
  "referenceSolutions": { "PYTHON": "..." }
}
```

### Submissions

| Method | Route | Description |
| --- | --- | --- |
| POST | `/api/v1/submission/run` | `{ language, code, testCases }`; returns a verdict, not persisted |
| POST | `/api/v1/submission` | `{ problemId, language, code }`; uses stored hidden cases and saves the result |
| GET | `/api/v1/submission?problemId=&status=&page=&limit=` | Your submission history |
| GET | `/api/v1/submission/:id` | One submission (owner or admin) |

Supported `language` values: `C`, `CPP` (or `C++`), `JAVA`, `JAVASCRIPT`, `PYTHON`.

Example run response:

```json
{
  "success": true,
  "status": "ACCEPTED",
  "passed": true,
  "passedCount": 1,
  "totalCount": 1,
  "failedTestCase": null,
  "runtime": 12,
  "memory": 3421,
  "testCases": [
    {
      "testCaseIndex": 0,
      "status": "ACCEPTED",
      "passed": true,
      "stdout": "0 1\n",
      "stderr": "",
      "compileOutput": "",
      "message": null,
      "timeMs": 12,
      "memoryKb": 3421
    }
  ]
}
```

Verdicts: `ACCEPTED`, `WRONG_ANSWER`, `COMPILATION_ERROR`, `RUNTIME_ERROR`,
`TIME_LIMIT_EXCEEDED`, `MEMORY_LIMIT_EXCEEDED`, `INTERNAL_ERROR` (plus `PENDING`
while a submission record exists without a result).

Notes:
- Submission test cases always come from the database; client-supplied cases are
  only accepted by `/run`.
- Outputs are compared after normalizing CRLF and trailing whitespace.
- Language IDs live in `backend/src/libs/judge0.lib.js` if your Judge0 image uses different ones.

---

## Future work

- Contests, leaderboard, streaks
- Custom checkers (currently exact output comparison with trailing-whitespace normalization)
- Callback-based judging instead of polling

---

## Author

**Abhijeet** — https://github.com/iabhiijeet

Licensed under the MIT License.
