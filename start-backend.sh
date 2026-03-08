#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/backend"
[ -f .env ] && set -a && source .env && set +a
./mvnw spring-boot:run
