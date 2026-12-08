// @ts-check

// node:http로 서버를 만들고 3000번 포트에서 HTML 문자열을 응답한다.

import http from "node:http";

/**
 * url 경로를 전달받아 경로에 따라 화면 내용과 status를 반환한다.
 * req나 res없이 경로 문자열만 받고, shared/로 옮겨 브라우저에서도 실행할 예정.
 *
 * @param {string | undefined} url
 * @returns {{html: string, status: number}}
 */
const renderApp = (url) => {
  console.log("renderApp 실행");

  if (url === "/") {
    return {
      html: "<div>Hi there, this is SSR.</div>",
      status: 200,
    };
  } else {
    return {
      html: "<div>404 Not Found System</div>",
      status: 404,
    };
  }
};

/**
 * HTML 조각을 HTML 전체 문서로 감싼다.
 *
 * @param {string} html
 * @returns {string}
 */
const createHtmlDocument = (html) => {
  return `
<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>mini-ssr</title>
  </head>
  <body>
    <div id="app">${html}</div>  <!-- Stage 3에서 hydration할 기준점 -->
  </body>
</html>
`;
};

const server = http.createServer((req, res) => {
  const result = renderApp(req.url);
  res.writeHead(result.status, { "Content-Type": "text/html; charset=utf-8" });
  res.end(createHtmlDocument(result.html));
});

server.listen(3000, "localhost", () => {
  console.log(`[mini-ssr] server process started at ${new Date().toLocaleTimeString()}`);
});
