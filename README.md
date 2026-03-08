[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/NA35YsxO)
[![Open in Visual Studio Code](https://classroom.github.com/assets/open-in-vscode-2e0aaae1b6195c2367325f4f02e2d04e9abb55f0b24a779b69b11b9e10269abc.svg)](https://classroom.github.com/online_ide?assignment_repo_id=22644172&assignment_repo_type=AssignmentRepo)

# Notes: ! Pretty sure the webapp doesn't work on network only localhost for now. To be fixed. 
If you are having issues running backend it's because apache maven is not installed. See below.  

# How to Run

## Prerequisites

- **Redis:** `brew install redis` then `redis-server --daemonize yes` (or `./start-redis.sh`)
- **Backend `.env`:** Copy `backend/env.example` to `backend/.env` and fill in:
  - `SUPABASE_DB_URL` – JDBC URL from Supabase (Project Settings → Database)
  - `SUPABASE_DB_USER` – usually `postgres`
  - `SUPABASE_DB_PASSWORD`
  - `GEMINI_API_KEY` – from https://aistudio.google.com/apikeys (for OCR)

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Backend

```bash
cd backend
./mvnw spring-boot:run
```

The API runs at [http://localhost:8000](http://localhost:8000); GraphiQL at [http://localhost:8000/graphiql](http://localhost:8000/graphiql).

---

### Maven / Backend troubleshooting

- **Use the wrapper:** Run `./mvnw` from the `backend/` directory, not `mvn`. The wrapper (e.g. `mvnw`, `.mvn/wrapper/`) is committed so you don't need Maven installed.
- **"No such file or directory: ./mvnw":** Make sure you're in the repo's `backend/` folder and that `mvnw` and `.mvn/wrapper/` are present (they should be in version control).
- **"multiModuleProjectDirectory system property is not set":** The wrapper script should set this. If you see it, ensure you're using the project's `mvnw` and didn't replace it with a different one.
- **"Unable to locate a Java Runtime":** You need a JDK (e.g. 17 for Spring Boot). On macOS: `brew install openjdk@17`.
- **Jansi / "restricted method" warnings:** These come from Maven's console library on newer Java and are safe to ignore. To hide them: `export MAVEN_OPTS="--enable-native-access=ALL-UNNAMED"` before `./mvnw spring-boot:run`.
