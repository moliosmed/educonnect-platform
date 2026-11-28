export const publicUser = (u) => ({
  id: u.id,
  fullName: u.full_name ?? u.fullName,
  email: u.email,
  role: u.role,
  createdAt: u.created_at ?? u.createdAt,
});

export const serviceDto = (s) => ({
  id: s.id,
  tutorId: s.tutor_id ?? s.tutorId,
  tutorName: s.tutor_name ?? s.tutorName ?? null,
  title: s.title,
  description: s.description,
  category: s.category,
  level: s.level ?? null,
  hourlyRateMAD: s.hourly_rate_mad ?? s.hourlyRateMAD,
  createdAt: s.created_at ?? s.createdAt,
});

export const bookingDto = (b) => ({
  id: b.id,
  serviceId: b.service_id ?? b.serviceId,
  tutorId: b.tutor_id ?? b.tutorId,
  studentId: b.student_id ?? b.studentId,
  serviceTitle: b.service_title ?? b.serviceTitle ?? null,
  studentName: b.student_name ?? b.studentName ?? null,
  studentEmail: b.student_email ?? b.studentEmail ?? null,
  tutorName: b.tutor_name ?? b.tutorName ?? null,
  date: b.date,
  timeSlot: b.time_slot ?? b.timeSlot,
  status: b.status,
  meetingLink: b.meeting_link ?? b.meetingLink ?? null,
  createdAt: b.created_at ?? b.createdAt,
});
