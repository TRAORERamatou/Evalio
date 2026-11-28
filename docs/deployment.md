# Evalio — API Deployment Guide (T17)

Reference: [Architecture — Deployment](03-architecture.md#7-deployment) and [ADR-001](adr/001-docker-for-api-and-local-stack.md).

## 1. Local Docker stack
```bash
cp .env.docker.example .env      # set JWT_ACCESS_SECRET (32+ chars)
docker compose up --build
curl -fsS http://localhost:3000/api/v1/health
```
Expected response: `{"data":{"status":"ok"}}`.

Production image verification:
```bash
docker build --target runtime -t evalio-api ./api
```

## 2. MongoDB Atlas (production database)
1. Create a free **M0** cluster on MongoDB Atlas (nearest region to the API host).
2. Under **Database Access**, create a dedicated user with read/write access to the `evalio` database.
3. Under **Network Access**, allow the API host egress IPs (or `0.0.0.0/0` when using dynamic Render IPs).
4. Copy the connection string (`mongodb+srv://...`) and include the database name (`/evalio?retryWrites=true&w=majority`). Never commit this URI.

## 3. Render deployment (Docker runtime)
`render.yaml` at the repository root defines the `evalio-api` web service using `api/Dockerfile` (target `runtime` is the final stage).

1. Connect the GitHub repository in Render (**New → Blueprint** or **New → Web Service** with Docker).
2. Set the secret environment variables in the Render dashboard:
   - `NODE_ENV=production`
   - `PORT=3000`
   - `MONGODB_URI=<Atlas connection string>`
   - `JWT_ACCESS_SECRET=<random 48-byte hex string>`
3. Verify the health check after deploy:
   ```bash
   curl -fsS https://<your-service>.onrender.com/api/v1/health
   ```
4. Save the production base URL (`https://<your-service>.onrender.com/api/v1`) in GitHub **Settings → Secrets and variables → Actions → Variables** as `PROD_API_URL` (used for `--dart-define=API_URL=...`).
