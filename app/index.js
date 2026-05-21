const http = require("http");

const PORT = process.env.APP_PORT || 3000;
const ENV  = process.env.APP_ENV  || "development";

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok" }));
    return;
  }
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end(`Hello World — env: ${ENV}, port: ${PORT}\n`);
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT} (env: ${ENV})`);
});
