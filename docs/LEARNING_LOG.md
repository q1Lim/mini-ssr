# Learning Log

> Stage마다 하나씩 추가한다. 길게 쓰지 말고, **나중에 면접에서 말할 수 있는 수준**으로 쓴다.

---

<!-- ===== 템플릿 (복사해서 사용) =====

## Stage N — 제목 (YYYY-MM-DD)

### 목표
- 이 단계에서 확인하고 싶었던 것 한 줄

### 내가 이해한 원리 (내 말로)
- 

### 구현 핵심
- 파일 / 함수 / 데이터 흐름

### 막혔던 문제
- **증상**:
- **원인**:
- **해결**:
- **배운 점**:

### 확인 방법
- (curl 결과, DevTools 스크린샷 경로 등)

### React / Next.js에서는?
- 내가 만든 것이 프레임워크의 어떤 기능에 해당하는지 (예: loader ↔ getServerSideProps)

### 아직 모르는 것 / 다음에 볼 것
- 

===== 템플릿 끝 ===== -->

## Stage 0 — 세팅 (2026-12-04)

### 목표
- `npm run dev`로 서버 프로세스가 뜨고, 저장하면 자동으로 재시작되는 개발 환경을 만든다.

### 내가 이해한 원리 (내 말로)
- `"type": "module"`이면 ESM 형식으로 `import`와 `export`를 이용해 패키지 안의 모듈을 불러올 수 있다. `"type": "commonjs"`면 Node.js의 기본 방식인 `require`(불러오기)와 `module.exports`(내보내기)를 쓴다.
- 서버 모듈 최상단 상태는 하나의 JS 환경을 공유하기 때문에 다른 사용자의 데이터가 공유될 수 있다.
  - 처음 생각: "값이 변할 수 있어서 상태가 꼬인다" → 문제는 값이 바뀌는 것 자체가 아니라 **모든 요청이 그 값을 같이 쓴다**는 것
  - 브라우저는 탭마다 JS 환경이 따로라서 싱글톤을 써도 되지만, 서버는 JS 환경 하나가 모든 요청을 처리하므로 요청마다 새로 만들어야 한다 → Stage 5 "요청마다 store 분리"

### 구현 핵심
- `package.json`: `"type": "module"`, `engines.node >= 22`, `dev` 스크립트는 `node --watch src/server/index.js`
- `eslint.config.js`: `src/shared/**`에는 환경 전역을 열지 않음 → `window`, `process` 같은 걸 쓰면 `no-undef`로 바로 걸림
- `jsconfig.json` + `// @ts-check`: 빌드 없이 타입 체크
- 디렉토리 골격: `src/{server,client,shared/{components,router,store,api}}`, `public/`
- 런타임 의존성 0개. ESLint, Prettier, `@types/node`는 전부 `devDependencies`

### 막혔던 문제
- 없음

### 확인 방법
- `npm run dev` → `[mini-ssr] server process started at ...` 로그
- `src/server/index.js` 저장 → `Restarting ...` 후 로그가 다시 찍힘
- `npm run lint` → 에러 없음
- `"type"` 값별 `import http from 'node:http'` 동작 비교 실험 (직접 해 보고 에러 메시지 확인함)
  - `"type"` 없음: **실행은 됨 + 경고**. `[MODULE_TYPELESS_PACKAGE_JSON] ... doesn't parse as CommonJS. Reparsing as ES module because module syntax was detected. This incurs a performance overhead.` → 먼저 CommonJS로 파싱해 보고, 실패하면 ESM으로 **다시 파싱**한다 (파싱 두 번 = 성능 비용)
  - `"type": "commonjs"`: **실행 실패**. `SyntaxError: Cannot use import statement outside a module` → 스택에 `cjs/loader`가 보임 = CommonJS 로더가 처리했다. "commonjs"라고 명시하면 다시 파싱하는 단계 없이 바로 에러가 난다
  - `"type": "module"`: **경고 없이 정상 실행**

### React / Next.js에서는?
- `node --watch`는 프로세스 전체를 다시 시작한다. `next dev`나 Vite의 HMR(바뀐 모듈만 교체)과는 다르다.
- CRA나 Next에서는 소스에 `import`를 쓰고 `next.config.js`에는 `module.exports`를 썼다. 소스는 번들러가 변환해 줬고, 설정 파일은 Node가 CommonJS로 직접 읽었기 때문이다. 이 프로젝트는 빌드가 없어서 처음부터 ESM 하나로 통일했다.

### 아직 모르는 것 / 다음에 볼 것
- 브라우저는 `package.json`을 읽지 않는다. 그러면 같은 `shared/` 파일을 브라우저는 어떻게 ESM으로 아는가? → Stage 2에서 `<script type="module">`과 Network 탭으로 확인
  - Network 탭에 `package.json` 요청이 한 번도 없는지
  - `.js` 응답의 `Content-Type` 헤더
- 브라우저에서 `import x from 'lodash'` 같은 패키지 이름 import가 왜 안 되는가 → Stage 7 번들링과 연결


---

## Stage 1 — 문자열 SSR (`node:http`) (2026-12-08)

### 목표
- 프레임워크 없이 `node:http`만으로 완성된 HTML 문서를 응답해서, JS를 꺼도 화면이 보이게 한다.

### 내가 이해한 원리 (내 말로)
- 템플릿을 값으로 두면 고정된 문자열이 되기 때문에, 서버 시작 시점에 만든 그 문자열 하나를 모든 요청이 받는다.
- 화면만 404이고 상태 코드가 200이면 soft 404가 된다. 정상 페이지로 선언하지만 Not Found 페이지가 (검색 결과에) 올라갈 수 있고, 서버에서는 200으로 인지한다.
  - 회사에서 SPA + GraphQL을 쓸 때 데이터 요청이 실패해도 200으로 응답해서 Grafana가 에러 로그를 판별하지 못했고, 장애 등급을 정하기 어려웠다. 그래서 특정 에러 코드를 심고 Grafana에서 그 코드를 감지하는 방식으로 대응했다.
    - (피드백) 정확히는 GraphQL 자체가 아니라 **GraphQL 서버 구현의 HTTP 응답 관례**다. 리졸버 실행 중 에러가 나면 일부 필드만 실패할 수 있어서, HTTP 200 + 본문의 `data`(부분 결과)와 `errors` 배열로 응답한다. 쿼리 문법·검증 에러는 400을 주는 구현도 있다(예: 최신 Apollo Server).
    - (피드백) 에러 코드를 심는 방식은 보통 `errors[].extensions.code`(예: `UNAUTHENTICATED`)에 넣고 로그·메트릭에서 집계하는 표준적인 방법이다.
  - 운영 환경에 따라 정책을 어떻게 가져갈지가 중요하다. 어느 것이 맞다기보다, 어떤 환경에서 어떻게 효율적으로 감지하고 에러 로그를 관리하느냐의 문제다.
  - (피드백) 단, HTML 응답의 상태 코드는 검색엔진·브라우저처럼 **내가 정책을 심을 수 없는 외부**가 읽는다. 그래서 내부 정책으로 대체하기 어렵다.

### 구현 핵심
- `src/server/index.js` 하나에 세 역할을 나눴다.
  - `renderApp(url) → { html, status }`: **정하기**. 경로에 따라 화면 내용과 상태 코드를 함께 정한다. `req`/`res`를 모른다 → Stage 2에서 `shared/`로 이동 예정
  - `createHtmlDocument(html) → string`: **감싸기**. HTML 조각을 `<!doctype html>` 문서로 감싼다. 서버 전용
  - 요청 핸들러: **보내기**. `renderApp(req.url)` → `res.writeHead(status, ...)` → `res.end(createHtmlDocument(html))`
- 경로 판단(`if`)은 `renderApp` 한 곳에만 있다. 핸들러에는 분기가 없다.
- JSDoc + `@ts-check`로 타입 체크. `req.url`은 `string | undefined`라서 `renderApp`이 `undefined`도 받게 했다.

### 막혔던 문제
**1. 새로고침해도 렌더가 한 번만 일어남**
- **증상**: 새로고침을 여러 번 해도 `renderApp` 안의 로그가 서버 시작 때 한 번만 찍혔다.
- **원인**: 문서 틀을 모듈 최상단의 템플릿 문자열 **값**으로 두었다. 템플릿 문자열은 그 줄이 실행될 때 `${renderApp()}`까지 계산되고, 모듈은 한 번만 실행된다.
- **해결**: 문서 틀을 **함수**(`createHtmlDocument`)로 바꾸고 요청 핸들러 안에서 호출했다. 새로고침 세 번 → 로그 세 번 확인.
- **배운 점**: 값은 만들어질 때 한 번, 함수는 부를 때마다. "요청마다 렌더링"은 요청 핸들러 안에서 함수를 불러야 성립한다. Stage 5의 요청별 store 분리와 같은 원리.

**2. 상태 코드와 화면 내용이 따로 놂**
- **증상**: `/abc`에 404 상태 코드는 나가는데 화면은 홈 내용이었다. 경로를 바꾸면 한쪽만 바뀌었다.
- **원인**: 경로 판단이 두 곳(핸들러의 `if` = 상태 코드, `renderApp` = 내용)에 있었다.
- **해결**: `renderApp`이 `{ html, status }`를 함께 돌려주게 하고, 핸들러는 그 값으로 응답만 보내게 했다.
- **배운 점**: "정하기"(값을 돌려줌)와 "보내기"(`res`에 씀)를 나눈다. React 컴포넌트가 JSX를 돌려주기만 하고 DOM에 직접 쓰지 않는 것과 같은 구조.

**3. 요청 하나에 서버가 죽음**
- **증상**: curl 요청 후 `Empty reply from server`, 서버 터미널에 스택 트레이스와 `Failed running`.
- **원인**: 함수에 인자를 넘기지 않아 `undefined.url`을 읽었다. 요청 핸들러 안에서 처리되지 않은 에러가 나면 Node 프로세스 전체가 종료된다.
- **배운 점**: 사용자 한 명의 요청 에러가 모든 사용자의 서버를 내린다. → 체크리스트 "SSR 렌더 실패 시 대체 화면" 항목으로 나중에 다룸

**4. 로그가 안 찍히는 것처럼 보임**
- **증상**: curl 응답은 오는데 보고 있던 터미널에는 로그가 없었다.
- **원인**: 실제로 응답하던 서버는 몇 시간 전에 다른 터미널에서 띄운 프로세스였다.
- **배운 점**: 로그는 요청을 받은 서버 프로세스의 터미널에 찍힌다. 포트를 누가 쓰는지는 `lsof -iTCP:3000 -sTCP:LISTEN`으로 확인한다.

### 확인 방법
- `curl -s localhost:3000/` → `<!doctype html>`부터 시작하는 문서, `#app` 안에 내용
- `curl -i localhost:3000/abc` → `404 Not Found` + 404 내용
- DevTools → Disable JavaScript → 새로고침해도 내용이 보임
- 브라우저 콘솔에서 `(await fetch("/abc")).status` → `404`

### React / Next.js에서는?
- `renderApp(url)` ↔ `renderToString(<App />)`: 둘 다 `res`를 모르고 문자열(값)만 돌려준다. 응답 전송은 서버 프레임워크의 일
- `createHtmlDocument` ↔ Next.js `_document` / App Router의 root `layout`
- 404 상태 코드 ↔ Next.js `notFound()`. CSR SPA는 보통 모든 경로에 `index.html`을 200으로 줘서 soft 404가 된다

### 아직 모르는 것 / 다음에 볼 것
- `renderApp`의 `url` 타입을 `string | undefined`로 받았다. Stage 2에서 브라우저 쪽 호출에도 이 타입이 괜찮은지 확인
- 쿼리 스트링이 붙은 `/?a=1`은 지금 404로 간다. → Stage 4 라우터에서 경로(pathname)만 비교하도록
- 렌더 에러가 나도 서버가 죽지 않게 하는 방법 (에러 처리, fallback)
- 문서 틀을 JS 문자열이 아니라 `index.html` 파일로 분리 → Stage 2 `<!--app-html-->` 치환
