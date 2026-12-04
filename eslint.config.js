// @ts-check
import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

export default [
  { ignores: ['node_modules/', 'dist/'] },
  js.configs.recommended,
  // 설정 파일 등 루트 스크립트: Node 전역
  {
    files: ['*.js'],
    languageOptions: { globals: globals.node },
  },
  // 서버 전용: Node 전역만 허용
  {
    files: ['src/server/**/*.js'],
    languageOptions: { globals: globals.node },
  },
  // 브라우저 전용: 브라우저 전역만 허용
  {
    files: ['src/client/**/*.js', 'public/**/*.js'],
    languageOptions: { globals: globals.browser },
  },
  // shared/: 환경 전역을 일부러 열지 않는다 → window, document, process 등을 쓰면 no-undef 에러
  {
    files: ['src/shared/**/*.js'],
    languageOptions: { globals: {} },
  },
  prettier,
];
