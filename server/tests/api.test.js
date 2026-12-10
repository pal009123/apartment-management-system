const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret";

const app = require("../src/app");

let server;
let baseUrl;

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("GET /api/health returns 200 and service metadata", async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.status, "ok");
  assert.equal(body.service, "apartment-management-api");
  assert.ok(res.headers.get("x-response-time"));
});

test("GET /api returns API index with docs link", async () => {
  const res = await fetch(`${baseUrl}/api`);
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.docs, "/api/docs");
});

test("GET /api/docs.json serves valid OpenAPI 3.0 specification", async () => {
  const res = await fetch(`${baseUrl}/api/docs.json`);
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.openapi, "3.0.3");
  assert.ok(body.paths["/api/auth/login"]);
  assert.ok(body.paths["/api/apartments"]);
});

test("POST /api/auth/register validates bad payloads with 400", async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "A", email: "not-an-email", password: "123" })
  });
  const body = await res.json();

  assert.equal(res.status, 400);
  assert.ok(Array.isArray(body.errors));
  assert.ok(body.errors.length >= 2);
});

test("Protected endpoints reject unauthenticated requests with 401", async () => {
  const endpoints = [
    "/api/apartments",
    "/api/complaints",
    "/api/bills",
    "/api/visitors",
    "/api/announcements",
    "/api/amenities",
    "/api/notifications",
    "/api/users",
    "/api/weather"
  ];

  for (const endpoint of endpoints) {
    const res = await fetch(`${baseUrl}${endpoint}`);
    const body = await res.json();
    assert.equal(res.status, 401, `Expected 401 for ${endpoint}`);
    assert.equal(body.statusCode, 401);
    assert.equal(body.error, "Unauthorized");
  }

  const emptyBearerRes = await fetch(`${baseUrl}/api/apartments`, {
    headers: { Authorization: "Bearer " }
  });
  const emptyBearerBody = await emptyBearerRes.json();
  assert.equal(emptyBearerRes.status, 401);
  assert.equal(emptyBearerBody.statusCode, 401);
});

test("Unknown routes return 404 JSON error via centralized errorHandler", async () => {
  const res = await fetch(`${baseUrl}/api/non-existent-endpoint`);
  const body = await res.json();

  assert.equal(res.status, 404);
  assert.equal(body.statusCode, 404);
  assert.equal(body.error, "Not Found");
  assert.match(body.message, /Route not found/);
});
