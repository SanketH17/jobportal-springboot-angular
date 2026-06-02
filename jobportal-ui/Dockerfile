# ============================================================
# Stage 1: Build Angular app
# ============================================================
FROM node:20-alpine AS builder
WORKDIR /app

# Copy package files first for dependency layer caching.
# npm install only re-runs when package-lock.json changes.
COPY package.json package-lock.json ./

RUN npm ci --prefer-offline --no-audit --no-fund

# Copy source and build for production
COPY . .

RUN npm run build -- --configuration=production

# ============================================================
# Stage 2: Serve with Nginx
# ============================================================
FROM nginx:1.27-alpine AS runtime

# Remove default Nginx content and config
RUN rm -rf /usr/share/nginx/html/* && \
    rm /etc/nginx/conf.d/default.conf

# Angular 18 application builder outputs to dist/<name>/browser/
COPY --from=builder /app/dist/jobportal-ui/browser/ /usr/share/nginx/html/

# Copy custom Nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Nginx runs on port 80 by default
EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://localhost/health || exit 1