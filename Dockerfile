FROM node:20-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install

FROM node:20-slim
WORKDIR /app
ENV TZ=UTC

# Install cron
RUN apt-get update && apt-get install -y cron tzdata && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/node_modules ./node_modules
COPY . .

# Ensure line endings are LF for the cron file
RUN chmod 0644 cron/2fa-cron && crontab cron/2fa-cron
RUN mkdir -p /data /cron

EXPOSE 8080

# Start cron daemon AND the node server
CMD ["sh", "-c", "cron && node main.js"]