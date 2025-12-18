# Stage 1: Build dependencies
FROM node:20-slim AS builder
WORKDIR /app

# Copy package files first for better caching
COPY package*.json ./

# Install production dependencies
RUN npm install --production

# Stage 2: Final Runtime Image
FROM node:20-slim
WORKDIR /app

# Set the environment to UTC to ensure TOTP time-sync
ENV TZ=UTC

# Install cron for the periodic tasks and procps for debugging
RUN apt-get update && \
    apt-get install -y cron tzdata procps && \
    rm -rf /var/lib/apt/lists/*

# Copy node_modules from the builder stage
COPY --from=builder /app/node_modules ./node_modules

# Copy the rest of the application code
COPY . .

# 1. Ensure the cron file has the correct permissions
# 2. Register the cron job with the system
# 3. Create the required directories for persistent volumes
RUN chmod 0644 cron/2fa-cron && \
    crontab cron/2fa-cron && \
    mkdir -p /data /cron

# Expose the API port
EXPOSE 8080

# Start the cron daemon AND the Node.js API server simultaneously
CMD ["sh", "-c", "cron && node main.js"]