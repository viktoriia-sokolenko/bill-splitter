#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "=== Bill Split App ==="

# Load backend env if present
if [[ -f backend/.env ]]; then
  set -a
  source backend/.env
  set +a
  echo "Loaded backend/.env"
fi

# 1. Start Redis (if not already running)
if command -v redis-cli &>/dev/null; then
  if redis-cli ping &>/dev/null; then
    echo "Redis already running."
  else
    echo "Starting Redis..."
    redis-server --daemonize yes 2>/dev/null || true
    sleep 1
    redis-cli ping &>/dev/null && echo "Redis started." || echo "Warning: Redis failed to start."
  fi
else
  echo "Warning: redis-cli not found. Install Redis: brew install redis"
fi

# 2. Start backend
echo "Starting backend (Spring Boot)..."
cd backend
./mvnw spring-boot:run &
BACKEND_PID=$!
cd ..

# 3. Start frontend (after backend has a moment to begin)
sleep 3
echo "Starting frontend (Next.js)..."
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "=== Services ==="
echo "  Frontend:  http://localhost:3000"
echo "  Backend:   http://localhost:8000"
echo "  GraphiQL:  http://localhost:8000/graphiql"
echo ""
echo "Press Ctrl+C to stop all services."

# Kill children on exit
trap 'kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit' INT TERM

wait
