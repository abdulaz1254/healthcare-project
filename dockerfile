# Multi-stage build for production optimization
# Stage 1: Build stage
FROM node:18-alpine AS builder

# Set working directory
WORKDIR /app

# Add package files
COPY package*.json ./
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

# Install dependencies for backend
WORKDIR /app/backend
RUN npm ci --only=production && npm cache clean --force

# Install dependencies for frontend
WORKDIR /app/frontend
RUN npm ci --only=production && npm cache clean --force

# Copy source code
WORKDIR /app
COPY . .

# Build frontend for production
WORKDIR /app/frontend
RUN npm run build

# Stage 2: Production stage
FROM node:18-alpine AS production

# Set NODE_ENV
ENV NODE_ENV=production

# Create app directory and user for security
RUN addgroup -g 1001 -S nodejs
RUN adduser -S healthcare -u 1001

# Set working directory
WORKDIR /app

# Install system dependencies for healthcare AI platform
RUN apk add --no-cache \
    # Security updates
    && apk upgrade \
    # Required for node-gyp and native modules
    python3 \
    make \
    g++ \
    # For health checks and debugging
    curl \
    # For image processing (medical images)
    vips-dev \
    # For PDF generation (medical reports)
    cairo-dev \
    pango-dev \
    # For timezone data
    tzdata \
    # For SSL/TLS
    ca-certificates \
    # For process management
    dumb-init \
    && rm -rf /var/cache/apk/*

# Copy package files and install production dependencies
COPY --from=builder /app/backend/package*.json ./backend/
WORKDIR /app/backend
RUN npm ci --only=production --silent && npm cache clean --force

# Copy built application from builder stage
WORKDIR /app
COPY --from=builder --chown=healthcare:nodejs /app/backend ./backend
COPY --from=builder --chown=healthcare:nodejs /app/frontend/build ./frontend/build

# Create necessary directories with proper permissions
RUN mkdir -p /app/logs /app/uploads /app/temp /app/data \
    && chown -R healthcare:nodejs /app/logs /app/uploads /app/temp /app/data \
    && chmod -R 755 /app/logs /app/uploads /app/temp /app/data

# Copy configuration files
COPY --chown=healthcare:nodejs docker/ ./docker/
COPY --chown=healthcare:nodejs .dockerignore ./

# Health check configuration
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:${PORT:-5000}/api/health || exit 1

# Switch to non-root user
USER healthcare

# Set working directory to backend
WORKDIR /app/backend

# Expose port (configurable via environment variable)
EXPOSE ${PORT:-5000}

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the application
CMD ["npm", "start"]

# Development stage (for local development)
FROM node:18-alpine AS development

# Set NODE_ENV
ENV NODE_ENV=development

# Create app directory
WORKDIR /app

# Install system dependencies
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    curl \
    git \
    bash \
    && rm -rf /var/cache/apk/*

# Copy package files
COPY package*.json ./
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

# Install all dependencies (including dev dependencies)
WORKDIR /app/backend
RUN npm install

WORKDIR /app/frontend
RUN npm install

# Copy source code
WORKDIR /app
COPY . .

# Create directories
RUN mkdir -p logs uploads temp data

# Expose ports for development (backend and frontend)
EXPOSE 5000 3000

# Start development server with hot reload
CMD ["npm", "run", "dev"]

# Testing stage
FROM development AS testing

# Set NODE_ENV for testing
ENV NODE_ENV=test

# Install additional testing dependencies
RUN npm install --global jest supertest

# Copy test files
COPY tests/ ./tests/

# Run tests
CMD ["npm", "run", "test"]

# Production with SSL/HTTPS support
FROM production AS production-ssl

# Switch back to root to install SSL certificates
USER root

# Install SSL certificate tools
RUN apk add --no-cache openssl

# Create SSL directory
RUN mkdir -p /app/ssl && chown -R healthcare:nodejs /app/ssl

# Copy SSL configuration
COPY --chown=healthcare:nodejs ssl/ ./ssl/

# Switch back to healthcare user
USER healthcare

# Expose HTTPS port
EXPOSE 443

# Start with SSL support
CMD ["npm", "run", "start:ssl"]

# Database migration stage
FROM production AS migration

# Switch back to root for migration tools
USER root

# Install MongoDB tools for database operations
RUN apk add --no-cache mongodb-tools

# Switch back to healthcare user
USER healthcare

# Run migrations
CMD ["npm", "run", "db:migrate"]

# Monitoring and logging stage
FROM production AS monitoring

# Switch to root for monitoring tools
USER root

# Install monitoring and logging tools
RUN apk add --no-cache \
    # Process monitoring
    htop \
    # Network monitoring
    netstat-nat \
    # Log aggregation
    rsyslog \
    # Performance monitoring
    sysstat \
    && rm -rf /var/cache/apk/*

# Create monitoring directories
RUN mkdir -p /app/monitoring/logs /app/monitoring/metrics \
    && chown -R healthcare:nodejs /app/monitoring

# Copy monitoring configuration
COPY --chown=healthcare:nodejs monitoring/ ./monitoring/

# Switch back to healthcare user
USER healthcare

# Expose monitoring ports
EXPOSE 9090 3001

# Start with monitoring
CMD ["npm", "run", "start:monitoring"]

# Load balancer stage (for multiple instances)
FROM nginx:alpine AS loadbalancer

# Install additional nginx modules
RUN apk add --no-cache nginx-mod-http-upstream-fair

# Copy nginx configuration for healthcare platform
COPY nginx/healthcare-lb.conf /etc/nginx/nginx.conf
COPY nginx/ssl.conf /etc/nginx/conf.d/ssl.conf
COPY nginx/security-headers.conf /etc/nginx/conf.d/security-headers.conf

# Copy SSL certificates (if available)
COPY ssl/certificates/ /etc/nginx/ssl/

# Create necessary directories
RUN mkdir -p /var/log/nginx /var/cache/nginx \
    && chown -R nginx:nginx /var/log/nginx /var/cache/nginx

# Health check for nginx
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD curl -f http://localhost/health || exit 1

# Expose HTTP and HTTPS ports
EXPOSE 80 443

# Start nginx
CMD ["nginx", "-g", "daemon off;"]

# Redis cache stage (for session management and caching)
FROM redis:7-alpine AS cache

# Copy Redis configuration optimized for healthcare data
COPY redis/redis-healthcare.conf /usr/local/etc/redis/redis.conf

# Create Redis data directory with proper permissions
RUN mkdir -p /data && chown redis:redis /data

# Expose Redis port
EXPOSE 6379

# Health check for Redis
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD redis-cli ping || exit 1

# Start Redis with custom configuration
CMD ["redis-server", "/usr/local/etc/redis/redis.conf"]
