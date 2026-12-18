# 하루가계부

Supabase 계정으로 로그인해 사용자별 가계부를 관리하는 React + Vite 앱입니다. 거래 내역은 Supabase에 저장되며, Row Level Security 정책으로 각 사용자는 자신의 내역만 조회·추가·삭제할 수 있습니다.

## 로컬 실행

1. 의존성을 설치합니다.
   ```sh
   npm install
   ```
2. `.env.example`을 `.env.local`로 복사하고 Supabase 프로젝트의 URL과 anon/publishable key를 입력합니다.
   ```dotenv
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
   `service_role` 키는 브라우저 앱에 절대 넣지 마세요.
3. Supabase 대시보드의 SQL Editor에서 [거래 테이블 마이그레이션](./supabase/migrations/20261217000000_create_transactions.sql)을 실행합니다.
4. `npm run dev`를 실행하고 안내된 로컬 주소를 엽니다.

Supabase Auth의 이메일 확인이 켜져 있으면 가입 확인 메일을 인증한 뒤 로그인할 수 있습니다. Supabase Auth URL 설정에 로컬 앱 주소를 추가해 주세요.

## 확인 명령

```sh
npm run build
npm run lint
```
