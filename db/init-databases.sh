#!/bin/bash
set -e

# Create additional databases for Rails 8 (cache, queue, cable)
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    CREATE DATABASE wtsd_production_cache;
    CREATE DATABASE wtsd_production_queue;
    CREATE DATABASE wtsd_production_cable;
EOSQL
