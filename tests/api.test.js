import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Isolated real-PostgreSQL-in-WASM database for the test run.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'educonnect-test-'));
process.env.PGLITE_DATA_DIR = path.join(tmp, 'db');
delete process.env.DATABASE_URL;
process.env.JWT_SECRET = 'test-only-secret';
process.env.AUTO_SEED = 'false';

const { initDb } = await import('../server/config/initDb.js');
const { createApp } = await import('../server/app.js');
const { db } = await import('../server/config/db.js');

await initDb();
const server = createApp().listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await db.close();
  fs.rmSync(tmp, { recursive: true, force: true });
});

async function request(method, urlPath, body, token) {
  const res = await fetch(`${base}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: res.status, data: await res.json() };
}

const stamp = Date.now();
const tutorEmail = `tutor${stamp}@example.com`;
const studentEmail = `student${stamp}@example.com`;
const password = 'Demo1234!';

function futureDate(daysAhead = 3) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

test('health endpoint and empty catalog work', async () => {
  const health = await request('GET', '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');
  const catalog = await request('GET', '/api/services');
  assert.equal(catalog.status, 200);
  assert.ok(Array.isArray(catalog.data.services));
});

test('registration, duplicate protection and login', async () => {
  const student = await request('POST', '/api/auth/register', {
    fullName: 'Test Student', email: studentEmail, password, role: 'student',
  });
  assert.equal(student.status, 201);
  assert.equal(student.data.user.role, 'student');
  assert.ok(student.data.token);

  const duplicate = await request('POST', '/api/auth/register', {
    fullName: 'Test Student', email: studentEmail, password, role: 'student',
  });
  assert.equal(duplicate.status, 409);

  const badLogin = await request('POST', '/api/auth/login', { email: studentEmail, password: 'wrongpass' });
  assert.equal(badLogin.status, 401);

  const goodLogin = await request('POST', '/api/auth/login', { email: studentEmail, password });
  assert.equal(goodLogin.status, 200);
  assert.ok(goodLogin.data.token);

  const badInput = await request('POST', '/api/auth/register', {
    fullName: 'A', email: 'nope', password: '123', role: 'student',
  });
  assert.equal(badInput.status, 400);
});

test('services, availability, conflict prevention and role guards', async () => {
  const tutorReg = await request('POST', '/api/auth/register', {
    fullName: 'Test Tutor', email: tutorEmail, password, role: 'tutor',
  });
  assert.equal(tutorReg.status, 201);
  const tutorToken = tutorReg.data.token;
  const studentLogin = await request('POST', '/api/auth/login', { email: studentEmail, password });
  const studentToken = studentLogin.data.token;

  const forbidden = await request('POST', '/api/services', {
    title: 'Forbidden', description: 'A student cannot publish a service', category: 'X', hourlyRateMAD: 10,
  }, studentToken);
  assert.equal(forbidden.status, 403);

  const noToken = await request('POST', '/api/services', {
    title: 'Anonymous', description: 'Anonymous users cannot publish services', category: 'X', hourlyRateMAD: 10,
  });
  assert.equal(noToken.status, 401);

  const created = await request('POST', '/api/services', {
    title: 'Algebra Masterclass', description: 'Live algebra and exam preparation sessions.',
    category: 'Mathematics', level: 'High school', hourlyRateMAD: 125,
  }, tutorToken);
  assert.equal(created.status, 201);
  const serviceId = created.data.service.id;

  const filtered = await request('GET', '/api/services?category=mathematics&maxPrice=130');
  assert.equal(filtered.status, 200);
  assert.ok(filtered.data.services.some((s) => s.id === serviceId));

  const tooExpensive = await request('GET', '/api/services?maxPrice=10');
  assert.equal(tooExpensive.data.count, 0);

  const date = futureDate(3);
  const slots = ['15:00-16:00', '16:00-17:00'];
  const added = await request('POST', '/api/availability', { date, timeSlots: slots }, tutorToken);
  assert.equal(added.status, 201);
  assert.equal(added.data.created, 2);

  const available = await request('GET', `/api/availability/${tutorReg.data.user.id}?date=${date}`);
  assert.equal(available.data.count, 2);
  assert.equal(available.data.slots[0].isBooked, false);

  const booked = await request('POST', '/api/bookings', {
    serviceId, date, timeSlot: '15:00-16:00',
  }, studentToken);
  assert.equal(booked.status, 201);
  assert.equal(booked.data.booking.date, date);
  assert.equal(booked.data.booking.status, 'pending');
  const bookingId = booked.data.booking.id;

  const doubleBooked = await request('POST', '/api/bookings', {
    serviceId, date, timeSlot: '15:00-16:00',
  }, studentToken);
  assert.equal(doubleBooked.status, 409);

  const afterBook = await request('GET', `/api/availability/${tutorReg.data.user.id}?date=${date}`);
  assert.equal(afterBook.data.slots.find((s) => s.timeSlot === '15:00-16:00').isBooked, true);

  const studentPatch = await request('PATCH', `/api/bookings/${bookingId}`, { status: 'confirmed' }, studentToken);
  assert.equal(studentPatch.status, 403);

  const confirmed = await request('PATCH', `/api/bookings/${bookingId}`, {
    status: 'confirmed', meetingLink: 'https://meet.example.com/room',
  }, tutorToken);
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.data.booking.status, 'confirmed');
  assert.equal(confirmed.data.booking.meetingLink, 'https://meet.example.com/room');

  const studentView = await request('GET', '/api/bookings', undefined, studentToken);
  assert.equal(studentView.data.count, 1);
  const tutorView = await request('GET', '/api/bookings', undefined, tutorToken);
  assert.equal(tutorView.data.count, 1);
  assert.equal(tutorView.data.bookings[0].studentName, 'Test Student');

  const cancelled = await request('DELETE', `/api/bookings/${bookingId}`, undefined, studentToken);
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.data.booking.status, 'cancelled');

  // Cancelling frees the slot again.
  const rebooked = await request('POST', '/api/bookings', {
    serviceId, date, timeSlot: '15:00-16:00',
  }, studentToken);
  assert.equal(rebooked.status, 201);
});
