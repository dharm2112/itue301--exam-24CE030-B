const assert = require("node:assert/strict");
const test = require("node:test");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const authenticate = require("../middleware/authenticate");
const { login, register } = require("../controllers/authController");

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("patient registration rejects an invalid email before database access", async () => {
  const res = createResponse();

  await register(
    {
      body: {
        name: "MediSlot Student",
        email: "not-an-email",
        password: "password123",
        phone: "9876543210",
      },
    },
    res,
  );

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, "Enter a valid email address.");
});

test("patient registration requires a password of at least eight characters", async () => {
  const res = createResponse();

  await register(
    {
      body: {
        name: "MediSlot Student",
        email: "student@example.com",
        password: "short",
        phone: "9876543210",
      },
    },
    res,
  );

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /8 or more characters/);
});

test("public registration assigns the patient role even if a doctor role is submitted", async () => {
  const originalSecret = process.env.JWT_SECRET;
  const originalSave = User.prototype.save;
  process.env.JWT_SECRET = "unit-test-secret";
  User.prototype.save = async function saveWithoutDatabase() {
    return this;
  };

  try {
    const res = createResponse();

    await register(
      {
        body: {
          name: "MediSlot Student",
          email: "student@example.com",
          password: "password123",
          phone: "9876543210",
          role: "doctor",
        },
      },
      res,
    );

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.user.role, "patient");
    assert.equal(res.body.user.password, undefined);
    const tokenPayload = jwt.verify(res.body.token, "unit-test-secret");
    assert.equal(tokenPayload.role, "patient");
    assert.equal(tokenPayload.id, res.body.user.id);
  } finally {
    User.prototype.save = originalSave;
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  }
});

test("doctor login returns the database role and excludes the password", async () => {
  const originalSecret = process.env.JWT_SECRET;
  const originalFindOne = User.findOne;
  process.env.JWT_SECRET = "unit-test-secret";

  const user = new User({
    name: "Doctor Example",
    email: "doctor@example.com",
    password: await bcrypt.hash("doctorpass123", 4),
    role: "doctor",
  });

  User.findOne = () => ({
    select: async () => user,
  });

  try {
    const res = createResponse();

    await login(
      {
        body: {
          email: "doctor@example.com",
          password: "doctorpass123",
        },
      },
      res,
    );

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.user.role, "doctor");
    assert.equal(res.body.user.password, undefined);
  } finally {
    User.findOne = originalFindOne;
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  }
});

test("login rejects missing credentials before database access", async () => {
  const res = createResponse();

  await login({ body: { email: "student@example.com" } }, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, "Email and password are required.");
});

test("protected endpoints reject requests without a bearer token", () => {
  const res = createResponse();
  let nextCalled = false;

  authenticate(
    { get: () => undefined },
    res,
    () => {
      nextCalled = true;
    },
  );

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, "Sign in to continue.");
  assert.equal(nextCalled, false);
});

test("protected endpoints reject malformed bearer tokens", () => {
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "unit-test-secret";

  try {
    const res = createResponse();
    let nextCalled = false;

    authenticate(
      { get: () => "Bearer invalid-token" },
      res,
      () => {
        nextCalled = true;
      },
    );

    assert.equal(res.statusCode, 401);
    assert.match(res.body.message, /invalid or expired/);
    assert.equal(nextCalled, false);
  } finally {
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  }
});

test("protected endpoints accept a valid bearer token", () => {
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "unit-test-secret";

  try {
    const token = jwt.sign(
      { role: "doctor" },
      "unit-test-secret",
      { subject: "doctor-id", expiresIn: "1m" },
    );
    const req = { get: () => `Bearer ${token}` };
    const res = createResponse();
    let nextCalled = false;

    authenticate(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.deepEqual(req.user, { id: "doctor-id", role: "doctor" });
    assert.deepEqual(req.auth, { userId: "doctor-id", role: "doctor" });
  } finally {
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  }
});
