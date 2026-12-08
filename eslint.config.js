// @ts-check
import js from "@eslint/js";
import globals from "globals";
import prettier from "eslint-config-prettier";
import { builtinModules } from "node:module";

// 브라우저에서 실행될 코드(shared/, client/)가 Node 내장 모듈을 import하지 못하게 막는다.
// "node:fs"처럼 접두사가 붙은 형태와 "fs"처럼 접두사 없는 형태를 모두 막는다.
const noNodeBuiltins = {
  "no-restricted-imports": [
    "error",
    {
      paths: builtinModules.map((name) => ({
        name,
        message: "Node 전용 모듈이에요. 브라우저에서도 실행되는 코드에서는 쓸 수 없어요.",
      })),
      patterns: [
        {
          group: ["node:*"],
          message: "Node 전용 모듈이에요. 브라우저에서도 실행되는 코드에서는 쓸 수 없어요.",
        },
      ],
    },
  ],
};

export default [
  { ignores: ["node_modules/", "dist/"] },
  js.configs.recommended,
  // 모든 파일 공통 규칙
  {
    rules: {
      // `==` 대신 `===`만 쓴다 (null 비교는 예외 없이 동일하게 적용)
      eqeqeq: ["error", "always"],
      // 꼭 받아야 하지만 쓰지 않는 인자는 `_`로 시작하게 이름 붙이면 허용
      // 예: Express 에러 미들웨어 (err, req, res, _next)
      "no-unused-vars": ["error", { argsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" }],
    },
  },
  // 설정 파일 등 루트 스크립트: Node 전역
  {
    files: ["*.js"],
    languageOptions: { globals: globals.node },
  },
  // 서버 전용: Node 전역만 허용
  {
    files: ["src/server/**/*.js"],
    languageOptions: { globals: globals.node },
  },
  // 브라우저 전용: 브라우저 전역만 허용 + Node 내장 모듈 import 금지
  {
    files: ["src/client/**/*.js", "public/**/*.js"],
    languageOptions: { globals: globals.browser },
    rules: noNodeBuiltins,
  },
  // shared/: 서버와 브라우저 양쪽에 다 있는 전역만 연다.
  // window, document, process 등을 쓰면 no-undef 에러, node:* import는 no-restricted-imports 에러
  {
    files: ["src/shared/**/*.js"],
    languageOptions: {
      globals: {
        console: "readonly",
        URL: "readonly",
        URLSearchParams: "readonly",
      },
    },
    rules: noNodeBuiltins,
  },
  prettier,
];
