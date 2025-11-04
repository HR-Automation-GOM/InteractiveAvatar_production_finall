# 1) Build your Next.js app
FROM node:20-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

# 2) Serve it on port 8080
FROM node:20-alpine
WORKDIR /app
RUN npm install -g pnpm

COPY --from=builder /app .

ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080

# This will run: `next start -p 8080`
CMD ["pnpm", "start"]
