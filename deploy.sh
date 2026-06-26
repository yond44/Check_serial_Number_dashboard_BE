#!/bin/bash

set -e

echo "Stopping previous containers..."
docker-compose down

echo "Building images (if needed)..."
docker-compose build

echo "Bringing up the stack..."
docker-compose up -d

echo "Deployment complete. Current status:"
docker-compose ps