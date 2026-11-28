import './config/env.js';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from './config/db.js';
import { initDb } from './config/initDb.js';

export const DEMO_PASSWORD = 'Demo1234!';

function dayOffset(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export async function seedDatabase() {
  const { rows: [{ n }] } = await db.query('SELECT COUNT(*)::int AS n FROM users');
  if (n > 0) return { seeded: false, reason: 'Database already contains users.' };

  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const insertUser = async (fullName, email, role) => {
    const { rows } = await db.query(
      `INSERT INTO users (full_name, email, password_hash, role) VALUES ($1,$2,$3,$4)
       RETURNING id, full_name, email, role`,
      [fullName, email.toLowerCase(), hash, role],
    );
    return rows[0];
  };

  const youssef = await insertUser('Youssef El Amrani', 'youssef@educonnect.ma', 'tutor');
  const aicha = await insertUser('Aicha Bennani', 'aicha@educonnect.ma', 'tutor');
  const omar = await insertUser('Omar Idrissi', 'omar@educonnect.ma', 'tutor');
  const salma = await insertUser('Salma Bennani', 'salma@educonnect.ma', 'student');

  const insertService = async (tutorId, title, description, category, level, rate) => {
    const { rows } = await db.query(
      `INSERT INTO services (tutor_id, title, description, category, level, hourly_rate_mad)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [tutorId, title, description, category, level, rate],
    );
    return rows[0].id;
  };

  const mathsService = await insertService(
    youssef.id, 'Baccalaureate Mathematics Online Tutoring',
    'One-on-one live problem-solving sessions via video call. Algebra, calculus and exam preparation.',
    'Mathematics', 'High school', 120,
  );
  await insertService(
    youssef.id, 'Physics & STEM Mentorship',
    'Mechanics, electricity and scientific reasoning explained step by step in English or French.',
    'Physics', 'High school', 140,
  );
  const frenchService = await insertService(
    aicha.id, 'French Language Conversation & Exam Prep',
    'Conversation practice, grammar correction and DELF/ALL exam preparation for all levels.',
    'Languages', 'All levels', 100,
  );
  const webService = await insertService(
    omar.id, 'Full-Stack Web Development Mentorship',
    'Practical React, Node.js and PostgreSQL coaching with code review and project guidance.',
    'Programming', 'Beginner to intermediate', 180,
  );

  const slots = ['09:00-10:00', '11:00-12:00', '18:00-19:00', '20:00-21:00'];
  for (const tutor of [youssef, aicha, omar]) {
    for (let day = 1; day <= 14; day += 1) {
      await db.query(
        `INSERT INTO availability (tutor_id, date, time_slot)
         SELECT $1, $2, unnest($3::text[]) ON CONFLICT (tutor_id, date, time_slot) DO NOTHING`,
        [tutor.id, dayOffset(day), slots],
      );
    }
  }

  await db.query(
    `INSERT INTO bookings (student_id, service_id, tutor_id, date, time_slot, status, meeting_link)
     VALUES ($1,$2,$3,$4,$5,'confirmed',$6)`,
    [salma.id, mathsService, youssef.id, dayOffset(1), '18:00-19:00', 'https://meet.google.com/abc-defg-hij'],
  );
  await db.query(
    `INSERT INTO bookings (student_id, service_id, tutor_id, date, time_slot, status)
     VALUES ($1,$2,$3,$4,$5,'pending')`,
    [salma.id, frenchService, aicha.id, dayOffset(2), '11:00-12:00'],
  );
  await db.query(
    `INSERT INTO bookings (student_id, service_id, tutor_id, date, time_slot, status)
     VALUES ($1,$2,$3,$4,$5,'pending')`,
    [salma.id, webService, omar.id, dayOffset(3), '20:00-21:00'],
  );

  return {
    seeded: true,
    users: 4,
    services: 4,
    tutors: 3,
    demoPassword: DEMO_PASSWORD,
  };
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  await initDb();
  const result = await seedDatabase();
  console.log('Seed result:', JSON.stringify(result));
  await db.close();
}
