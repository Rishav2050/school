const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('./db');

async function seed() {
  try {
    await db.initialize();
    console.log('Seeding database...');

    const passwordHash = bcrypt.hashSync('Password123!', 10);
    const dateStr = new Date().toISOString().split('T')[0];
    const timeStr = new Date().toISOString();

    // 1. Seed Admin
    const adminsCount = await db.execute('SELECT COUNT(*) AS CNT FROM admins');
    if (adminsCount.rows[0].CNT === 0) {
      const adminId = uuidv4();
      await db.execute(
        'INSERT INTO admins (id, username, password_hash, created_at) VALUES (:id, :username, :password_hash, :created_at)',
        { id: adminId, username: 'admin', password_hash: passwordHash, created_at: timeStr },
        { autoCommit: true }
      );
      console.log('✔ Admin account seeded: admin / Password123!');
    }

    // 2. Seed Teachers
    const teachersCount = await db.execute('SELECT COUNT(*) AS CNT FROM teachers');
    let teacherIds = [];
    if (teachersCount.rows[0].CNT === 0) {
      const sampleTeachers = [
        { name: 'Sarah Jenkins', email: 'sarah.j@school.edu', phone: '555-0101', subjects: 'Mathematics, Calculus', qualification: 'M.Sc. Mathematics' },
        { name: 'David Miller', email: 'david.m@school.edu', phone: '555-0102', subjects: 'Physics, Chemistry', qualification: 'Ph.D. Physics' },
        { name: 'Elena Rostova', email: 'elena.r@school.edu', phone: '555-0103', subjects: 'English Literature, Creative Writing', qualification: 'M.A. English' }
      ];

      for (const t of sampleTeachers) {
        const id = uuidv4();
        await db.execute(
          `INSERT INTO teachers (id, name, subjects, email, phone, join_date, qualification, password_hash, created_at)
           VALUES (:id, :name, :subjects, :email, :phone, :join_date, :qualification, :password_hash, :created_at)`,
          {
            id,
            name: t.name,
            subjects: t.subjects,
            email: t.email,
            phone: t.phone,
            join_date: '2024-09-01',
            qualification: t.qualification,
            password_hash: passwordHash,
            created_at: timeStr
          },
          { autoCommit: true }
        );
        teacherIds.push({ id, name: t.name });
      }
      console.log('✔ Seeding 3 Teachers done.');
    } else {
      const tRes = await db.execute('SELECT id, name FROM teachers');
      teacherIds = tRes.rows.map(r => ({ id: r.ID, name: r.NAME }));
    }

    // 3. Seed Classes
    const classesCount = await db.execute('SELECT COUNT(*) AS CNT FROM classes');
    let classIds = [];
    if (classesCount.rows[0].CNT === 0 && teacherIds.length >= 3) {
      const sampleClasses = [
        { name: 'Calculus AP', grade: 'Grade 12', section: 'A', teacher: teacherIds[0] },
        { name: 'Physics Mechanics', grade: 'Grade 11', section: 'B', teacher: teacherIds[1] },
        { name: 'Creative Writing', grade: 'Grade 10', section: 'A', teacher: teacherIds[2] }
      ];

      for (const c of sampleClasses) {
        const id = uuidv4();
        await db.execute(
          `INSERT INTO classes (id, name, grade, section, teacher_id, teacher_name, students_count, created_at)
           VALUES (:id, :name, :grade, :section, :teacher_id, :teacher_name, 0, :created_at)`,
          {
            id,
            name: c.name,
            grade: c.grade,
            section: c.section,
            teacher_id: c.teacher.id,
            teacher_name: c.teacher.name,
            created_at: timeStr
          },
          { autoCommit: true }
        );
        classIds.push({ id, name: c.name, grade: c.grade });
      }
      console.log('✔ Seeding 3 Classes done.');
    } else {
      const cRes = await db.execute('SELECT id, name, grade FROM classes');
      classIds = cRes.rows.map(r => ({ id: r.ID, name: r.NAME, grade: r.GRADE }));
    }

    // 4. Seed Students
    const studentsCount = await db.execute('SELECT COUNT(*) AS CNT FROM students');
    let studentIds = [];
    if (studentsCount.rows[0].CNT === 0 && classIds.length >= 3) {
      const sampleStudents = [
        { name: 'Alice Cooper', email: 'alice.c@student.edu', phone: '555-0201', parent: 'Grace Cooper', class: classIds[0] },
        { name: 'Bob Jones', email: 'bob.j@student.edu', phone: '555-0202', parent: 'Robert Jones', class: classIds[0] },
        { name: 'Charlie Brown', email: 'charlie.b@student.edu', phone: '555-0203', parent: 'Sally Brown', class: classIds[1] },
        { name: 'Daisy Miller', email: 'daisy.m@student.edu', phone: '555-0204', parent: 'Laura Miller', class: classIds[1] },
        { name: 'Ethan Hunt', email: 'ethan.h@student.edu', phone: '555-0205', parent: 'Benjamin Hunt', class: classIds[2] },
        { name: 'Fiona Gallagher', email: 'fiona.g@student.edu', phone: '555-0206', parent: 'Frank Gallagher', class: classIds[2] }
      ];

      for (const s of sampleStudents) {
        const id = uuidv4();
        await db.execute(
          `INSERT INTO students (id, name, grade, email, phone, enrollment_date, address, parent_contact, password_hash, class_id, created_at)
           VALUES (:id, :name, :grade, :email, :phone, :enrollment_date, :address, :parent_contact, :password_hash, :class_id, :created_at)`,
          {
            id,
            name: s.name,
            grade: s.class.grade,
            email: s.email,
            phone: s.phone,
            enrollment_date: '2024-09-05',
            address: '123 School Lane, Cityville',
            parent_contact: s.parent,
            password_hash: passwordHash,
            class_id: s.class.id,
            created_at: timeStr
          },
          { autoCommit: true }
        );
        studentIds.push({ id, name: s.name, classId: s.class.id, className: s.class.name });

        // Increment students count in corresponding class
        await db.execute(
          'UPDATE classes SET students_count = students_count + 1 WHERE id = :classId',
          { classId: s.class.id },
          { autoCommit: true }
        );
      }
      console.log('✔ Seeding 6 Students done.');
    } else {
      const sRes = await db.execute('SELECT id, name, class_id FROM students');
      studentIds = sRes.rows.map(r => ({ id: r.ID, name: r.NAME, classId: r.CLASS_ID }));
    }

    // 5. Seed Attendance
    const attendanceCount = await db.execute('SELECT COUNT(*) AS CNT FROM attendance');
    if (attendanceCount.rows[0].CNT === 0 && studentIds.length > 0) {
      const dates = [
        new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        new Date().toISOString().split('T')[0]
      ];

      for (const d of dates) {
        for (const s of studentIds) {
          if (!s.classId) continue;
          
          // Find class name
          const classMatch = classIds.find(c => c.id === s.classId);
          const className = classMatch ? classMatch.name : 'General';
          
          // Random status: 90% Present, 10% Absent
          const status = Math.random() > 0.1 ? 'Present' : 'Absent';
          await db.execute(
            `INSERT INTO attendance (id, student_id, student_name, class_id, class_name, "date", status, created_at)
             VALUES (:id, :studentId, :studentName, :classId, :className, :attDate, :status, :createdAt)`,
            {
              id: uuidv4(),
              studentId: s.id,
              studentName: s.name,
              classId: s.classId,
              className,
              attDate: d,
              status,
              createdAt: timeStr
            },
            { autoCommit: true }
          );
        }
      }
      console.log('✔ Seeding Attendance records done.');
    }

    // 6. Seed Grades
    const gradesCount = await db.execute('SELECT COUNT(*) AS CNT FROM grades');
    if (gradesCount.rows[0].CNT === 0 && studentIds.length > 0) {
      const subjects = ['Mathematics', 'Physics', 'English Literature'];
      const examTypes = ['Midterm Exam', 'Final Project', 'Homework Assignment'];

      for (const s of studentIds) {
        if (!s.classId) continue;

        // Add 3 grades for each student
        for (let i = 0; i < 3; i++) {
          const subject = subjects[i % subjects.length];
          const examType = examTypes[i % examTypes.length];
          const maxMarks = 100;
          // Random marks between 70 and 98
          const marks = Math.floor(Math.random() * 28) + 70;

          await db.execute(
            `INSERT INTO grades (id, student_id, student_name, class_id, subject, marks, max_marks, exam_type, "date", created_at)
             VALUES (:id, :studentId, :studentName, :classId, :subject, :marks, :max_marks, :examType, :examDate, :createdAt)`,
            {
              id: uuidv4(),
              studentId: s.id,
              studentName: s.name,
              classId: s.classId,
              subject,
              marks,
              max_marks: maxMarks,
              examType,
              examDate: dateStr,
              createdAt: timeStr
            },
            { autoCommit: true }
          );
        }
      }
      console.log('✔ Seeding Grades records done.');
    }

    console.log('🌱 Database seeded successfully!');
  } catch (err) {
    console.error('❌ Error seeding database:', err);
  } finally {
    await db.close();
  }
}

seed();
