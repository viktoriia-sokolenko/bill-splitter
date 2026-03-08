#!/usr/bin/env bash

if command -v redis-cli &>/dev/null; then
  if redis-cli ping &>/dev/null; then
    echo "Redis already running."
  else
    echo "Starting Redis..."
    redis-server --daemonize yes
    sleep 1
    redis-cli ping &>/dev/null && echo "Redis started." || echo "Redis failed to start."
  fi
else
  echo "redis-cli not found. Install Redis: brew install redis"
  exit 1
fi
