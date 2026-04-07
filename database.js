const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');
const os = require('os');
const fs = require('fs');

/**
 * DBMS Database Emulation (Pure-JS for max compatibility)
 * On Vercel, the filesystem is read-only except for /tmp.
 * This logic handles storage path switching and initialization.
 */

// Deployment target detection
const isVercel = process.env.VERCEL === '1';
const dbPath = isVercel 
  ? path.join(os.tmpdir(), 'db.json') 
  : path.join(__dirname, 'db.json');

// Initialize with defaults if file doesn't exist (crucial for /tmp)
if (isVercel && !fs.existsSync(dbPath)) {
  fs.writeFileSync(dbPath, JSON.stringify({}));
}

const adapter = new FileSync(dbPath);
const db = low(adapter);

// Initial Student Data Schema
db.defaults({
  users: [],
  departments: [
    { id: 1, name: 'Computer Science & Engineering', code: 'CSE', head: 'Dr. Rajesh Kumar' },
    { id: 2, name: 'Electronics & Communication', code: 'ECE', head: 'Dr. Priya Sharma' },
    { id: 3, name: 'Mechanical Engineering', code: 'MECH', head: 'Dr. Arun Patel' },
    { id: 4, name: 'Civil Engineering', code: 'CIVIL', head: 'Dr. Sunita Verma' },
    { id: 5, name: 'Information Technology', code: 'IT', head: 'Dr. Karthik Nair' },
    { id: 6, name: 'Electrical Engineering', code: 'EEE', head: 'Dr. Meera Iyer' },
    { id: 7, name: 'Biomedical Engineering', code: 'BME', head: 'Dr. Ravi Chandran' },
    { id: 8, name: 'Data Science', code: 'DS', head: 'Dr. Ananya Krishnan' }
  ],
  students: [
    { id: 1, student_id: 'STU2024001', first_name: 'Arjun', last_name: 'Mehta', email: 'arjun.mehta@student.edu', phone: '9876543210', date_of_birth: '2003-05-15', gender: 'Male', department_id: 1, department: 'Computer Science & Engineering', year: 2, semester: 3, gpa: 8.7, status: 'Active', blood_group: 'B+', guardian_name: 'Rajesh Mehta', guardian_phone: '9876543200', address: '42 MG Road, Bangalore', admission_date: '2024-04-07', created_at: new Date().toISOString() },
    { id: 2, student_id: 'STU2024002', first_name: 'Priya', last_name: 'Nair', email: 'priya.nair@student.edu', phone: '9876543211', date_of_birth: '2003-08-22', gender: 'Female', department_id: 1, department: 'Computer Science & Engineering', year: 2, semester: 3, gpa: 9.1, status: 'Active', blood_group: 'O+', guardian_name: 'Suresh Nair', guardian_phone: '9876543201', address: '15 Anna Nagar, Chennai', admission_date: '2024-04-07', created_at: new Date().toISOString() }
  ],
  courses: [],
  enrollments: [],
  activity_log: []
}).write();

module.exports = db;
