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

