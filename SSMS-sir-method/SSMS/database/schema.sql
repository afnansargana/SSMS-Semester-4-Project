CREATE DATABASE IF NOT EXISTS ssms_db;

USE ssms_db;

CREATE TABLE IF NOT EXISTS profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  full_name VARCHAR(160) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user',
  avatar_url VARCHAR(500),
  avatar_path VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS classes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS supervisors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  roll_number VARCHAR(80) NOT NULL UNIQUE,
  full_name VARCHAR(160) NOT NULL,
  cnic VARCHAR(30),
  cell_number VARCHAR(30),
  section VARCHAR(40),
  semester VARCHAR(40),
  faculty VARCHAR(160),
  department VARCHAR(160),
  class_id INT,
  supervisor_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE SET NULL,
  FOREIGN KEY (supervisor_id) REFERENCES supervisors(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  title VARCHAR(255),
  description TEXT,
  status VARCHAR(40),
  progress DOUBLE DEFAULT 0,
  deadline DATE,
  project_type VARCHAR(40),
  project_category VARCHAR(60),
  team_members TEXT,
  technologies TEXT,
  group_name VARCHAR(160),
  grade VARCHAR(20),
  score DOUBLE,
  total_marks DOUBLE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS institution_settings (
  id INT PRIMARY KEY,
  university_name VARCHAR(160) NOT NULL,
  campus_name VARCHAR(160) NOT NULL
);

INSERT IGNORE INTO institution_settings
VALUES (1, 'The Islamia University Of Bhawalpur', 'Baghdadul - Jaded Campus');

-- Signup ke baad admin banane ke liye:
-- UPDATE profiles SET role='admin' WHERE email='your-email@example.com';
