# CloudClip

Share a password, token or code snippet once. The text is encrypted in the browser, and the server only ever holds ciphertext. It is fetched with a 6-digit PIN, unlocked with an 8-character key, and deleted on a timer or at the first read.

- `frontend/`: Next.js, exported as static files
- `backend/`: Spring Boot, serves the API and the exported frontend

You need [bun](https://bun.sh), JDK 21 or newer, and Maven.

## Develop

Start the API on port 8080:

```bash
mvn -f backend/pom.xml spring-boot:run
```

In a second terminal, start the frontend on port 3000. It passes `/api` to port 8080.

```bash
cd frontend && bun install && bun run dev
```

Then open http://localhost:3000.

## Test

```bash
mvn -f backend/pom.xml test
```

```bash
cd frontend && bun test
```

The backend tests include the DynamoDB store, run against DynamoDB Local inside the test process. It needs no Docker or AWS account.

## Build and run

Build the frontend first. Maven copies `frontend/out` into the jar, and without it the jar serves only the API.

```bash
cd frontend && bun run build
```

```bash
mvn -f backend/pom.xml clean package
```

```bash
java -jar backend/target/cloudclip-2.0.0.jar
```

Then open http://localhost:8080. Browsers only allow the encryption on HTTPS or localhost, so opening it from another device needs HTTPS.

## Configure

Set these as environment variables.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `8080` | Server port |
| `CLIP_STORE` | `memory` | `memory` loses clips on restart. `dynamodb` keeps them |
| `CLIPS_TABLE_NAME` | none | Required for `dynamodb` |
| `TRUSTED_PROXIES` | none | Your proxy's addresses, such as `10.0.0.0/8`. **Set this behind a proxy**, or all visitors share one rate limit |
| `NEXT_PUBLIC_SITE_URL` | none | The public address, such as `https://cloudclip.example`. **Set it when building the frontend for production**: canonical links, the sitemap and link previews need it |
| `API_ORIGIN` | `http://localhost:8080` | Where the frontend development server sends `/api` |

The DynamoDB table needs a string partition key named `pin`, with TTL enabled on `expires_at`. The server uses the standard AWS region and credential settings, and needs `GetItem`, `PutItem` and `DeleteItem` on the table.
