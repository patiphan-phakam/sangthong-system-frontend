FROM node:20-alpine AS base

FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json yarn.lock* package-lock.json* pnpm-lock.yaml* ./
RUN \
    if [ -f yarn.lock ]; then yarn --frozen-lockfile; \
    elif [ -f package-lock.json ]; then npm ci; \
    elif [ -f pnpm-lock.yaml ]; then yarn global add pnpm && pnpm i --frozen-lockfile; \
    else echo "Lockfile not found." && exit 1; \
    fi

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# ค่าที่ฝังตอน build (next.config.js) — ไม่ส่ง = ใช้ค่า production เดิมใน next.config.js
# UAT: docker build --build-arg BACKEND_URL=https://uat.example.com/public --build-arg NEXTAUTH_URL=https://uat.example.com ...
ARG BACKEND_URL=""
ARG NEXTAUTH_URL=""
ARG AUTH_SECRET_KEY=""
# เว็บผู้แทน — UAT: --build-arg REP_PORTAL_URL=https://uat-rep.sangthongadmin.com · ไม่ส่ง = https://rep.sangthongadmin.com
ARG REP_PORTAL_URL=""
ENV BACKEND_URL=$BACKEND_URL NEXTAUTH_URL=$NEXTAUTH_URL AUTH_SECRET_KEY=$AUTH_SECRET_KEY REP_PORTAL_URL=$REP_PORTAL_URL

RUN yarn build

FROM base AS runner
WORKDIR /app

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

RUN mkdir .next
RUN chown nextjs:nodejs .next

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000

CMD ["node", "server.js"]