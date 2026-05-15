# --- 1단계: 의존성 설치 (Dependencies) ---
FROM node:18-alpine AS deps
# 패키지 설치에 필요한 라이브러리가 있다면 추가 (예: libc6-compat은 alpine 환경에서 일부 라이브러리 실행에 필요함)
RUN apk add --no-cache libc6-compat
WORKDIR /app

# 캐시 효율을 위해 package.json과 lock 파일만 먼저 복사
COPY package*.json ./
# 프로덕션 의존성만 설치 (Clean Install)
RUN npm ci --only=production

# --- 2단계: 실행 단계 (Runner) ---
FROM node:18-alpine AS runner
WORKDIR /app

# 보안을 위해 프로덕션 환경 변수 설정
ENV NODE_ENV=production

# 1단계에서 설치된 node_modules만 가져옴 (이미지 크기 최적화)
COPY --from=deps /app/node_modules ./node_modules
# 소스 코드 복사
COPY . .

# root 권한이 아닌 node 사용자 계정으로 실행 (보안 필수)
USER node

# 앱 포트 노출 (기본값 3000)
EXPOSE 3000

# 애플리케이션 실행
CMD ["node", "app.js"]
