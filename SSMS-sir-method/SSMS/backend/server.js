const express = require("express");
const cors = require("cors");
const mysql = require("mysql"); // sir wala package
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(
  cors({
    origin:
      process.env.CLIENT_URL ||
      "http://localhost:5173",
  }),
);
app.use(
  "/uploads",
  express.static(
    path.join(__dirname, "uploads"),
  ),
);

//database connection
const config = {
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "ssms_db",
  dateStrings: true,
};
// Pool: MySQL restart ho to bhi server band nahi hota; db.query waise hi chalta hai
const db = mysql.createPool(config);

// Error ka jawab: frontend "message" parhta hai
const fail = (res, err) => {
  console.log(err);
  if (err.code === "ER_DUP_ENTRY")
    return res.status(409).json({
      message:
        "A record with this unique value already exists.",
    });
  return res
    .status(500)
    .json({ message: err.message });
};

// db.query ko Promise bana diya, taake async/await use ho sake
const query = (con, sql, values) =>
  new Promise((resolve, reject) => {
    con.query(sql, values, (err, data) => {
      if (err) return reject(err);
      resolve(data);
    });
  });

// ---------- Middleware ----------
const requireAuth = (req, res, next) => {
  const token = (
    req.headers.authorization || ""
  ).replace(/^Bearer\s+/i, "");
  if (!token)
    return res.status(401).json({
      message: "Authentication required.",
    });
  jwt.verify(
    token,
    process.env.JWT_SECRET,
    (err, user) => {
      if (err)
        return res.status(401).json({
          message:
            "Session expired. Please log in again.",
        });
      req.user = user;
      next();
    },
  );
};
const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin")
    return res.status(403).json({
      message: "Admin access required.",
    });
  next();
};

app.get("/api/health", (req, res) => {
  db.query("SELECT 1", (err) => {
    if (err)
      return res.status(503).json({
        ok: false,
        database: "disconnected",
        message: err.message,
      });
    return res.json({
      ok: true,
      database: "connected",
    });
  });
});

// ---------- Login / Signup ----------
const publicUser = (u) => ({
  id: u.id,
  email: u.email,
  full_name: u.full_name,
  role: u.role,
  avatar_url: u.avatar_url,
  avatar_path: u.avatar_path,
});
const makeToken = (u) =>
  jwt.sign(
    { id: u.id, email: u.email, role: u.role },
    process.env.JWT_SECRET,
    {
      expiresIn:
        process.env.JWT_EXPIRES_IN || "7d",
    },
  );

app.post(
  "/api/auth/signup",
  async (req, res) => {
    try {
      const { email, password, fullName } =
        req.body;
      if (
        !email ||
        !/^\S+@\S+\.\S+$/.test(email) ||
        !password ||
        password.length < 8 ||
        !fullName ||
        fullName.trim().length < 2
      )
        return res.status(400).json({
          message:
            "Enter a valid name, email and password (minimum 8 characters).",
        });

      const exists = await query(
        db,
        "SELECT id FROM profiles WHERE email=?",
        [email.toLowerCase()],
      );
      if (exists.length)
        return res.status(409).json({
          message:
            "An account with this email already exists.",
        });

      const hash = await bcrypt.hash(
        password,
        12,
      );
      const result = await query(
        db,
        "INSERT INTO profiles (email,password_hash,full_name,role) VALUES (?)",
        [
          [
            email.toLowerCase(),
            hash,
            fullName.trim(),
            "user",
          ],
        ],
      );
      const rows = await query(
        db,
        "SELECT * FROM profiles WHERE id=?",
        [result.insertId],
      );
      return res.status(201).json({
        message:
          "Account created. You can now log in.",
        user: publicUser(rows[0]),
        token: makeToken(rows[0]),
      });
    } catch (err) {
      return fail(res, err);
    }
  },
);
//login check
app.post(
  "/api/auth/login",
  async (req, res) => {
    try {
      const { email, password } = req.body;
      const rows = await query(
        db,
        "SELECT * FROM profiles WHERE email=?",
        [String(email || "").toLowerCase()],
      );
      const u = rows[0];
      if (
        !u ||
        !(await bcrypt.compare(
          password || "",
          u.password_hash,
        ))
      )
        return res.status(401).json({
          message: "Invalid email or password.",
        });
      return res.json({
        user: publicUser(u),
        token: makeToken(u),
      });
    } catch (err) {
      return fail(res, err);
    }
  },
);

app.get(
  "/api/auth/me",
  requireAuth,
  (req, res) => {
    const sql =
      "SELECT id,email,full_name,role,avatar_url,avatar_path FROM profiles WHERE id=?";
    db.query(
      sql,
      [req.user.id],
      (err, data) => {
        if (err) return fail(res, err);
        if (!data.length)
          return res.status(401).json({
            message: "Account not found.",
          });
        return res.json({ user: data[0] });
      },
    );
  },
);

app.post(
  "/api/auth/forgot-password",
  (req, res) => {
    return res.json({
      message:
        "Password reset email needs SMTP configuration. Ask the project administrator to configure mail settings.",
    });
  },
);

app.post(
  "/api/auth/reset-password",
  requireAuth,
  async (req, res) => {
    try {
      const { password } = req.body;
      if (!password || password.length < 8)
        return res.status(400).json({
          message:
            "Password must be at least 8 characters.",
        });
      const hash = await bcrypt.hash(
        password,
        12,
      );
      await query(
        db,
        "UPDATE profiles SET password_hash=? WHERE id=?",
        [hash, req.user.id],
      );
      return res.json({
        message: "Password updated.",
      });
    } catch (err) {
      return fail(res, err);
    }
  },
);

app.post(
  "/api/auth/logout",
  requireAuth,
  (req, res) => {
    return res.json({
      message:
        "Logged out. Remove the saved token in the client.",
    });
  },
);

// ---------- Students ----------
const studentFields = [
  "roll_number",
  "full_name",
  "cnic",
  "cell_number",
  "section",
  "semester",
  "faculty",
  "department",
];
const projectFields = [
  "title",
  "description",
  "status",
  "progress",
  "deadline",
  "project_type",
  "project_category",
  "team_members",
  "technologies",
  "group_name",
  "grade",
  "score",
  "total_marks",
];

const parseList = (value) => {
  try {
    const list = JSON.parse(value);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

// Show All/Read /select
app.get(
  "/api/students",
  requireAuth,
  (req, res) => {
    const sql = `SELECT s.*, c.name AS class_name, sv.name AS supervisor_name, p.id AS project_id,
      ${projectFields.map((f) => "p." + f).join(",")}
    FROM students s
    LEFT JOIN classes c ON c.id = s.class_id
    LEFT JOIN supervisors sv ON sv.id = s.supervisor_id
    LEFT JOIN projects p ON p.student_id = s.id
    ORDER BY s.created_at DESC`;
    db.query(sql, (err, data) => {
      if (err) return fail(res, err);
      const students = new Map();
      data.forEach((row) => {
        if (!students.has(row.id))
          students.set(row.id, {
            ...row,
            projects: [],
          });
        if (!row.project_id) return;
        const project = { id: row.project_id };
        projectFields.forEach(
          (f) => (project[f] = row[f]),
        );
        project.team_members = parseList(
          row.team_members,
        );
        project.technologies = parseList(
          row.technologies,
        );
        students
          .get(row.id)
          .projects.push(project);
      });
      return res.json([...students.values()]);
    });
  },
);

// Dropdown lists
app.get(
  "/api/lookups",
  requireAuth,
  (req, res) => {
    db.query(
      "SELECT * FROM classes ORDER BY name",
      (err, classes) => {
        if (err) return fail(res, err);
        db.query(
          "SELECT * FROM supervisors ORDER BY name",
          (err, supervisors) => {
            if (err) return fail(res, err);
            return res.json({
              classes,
              supervisors,
            });
          },
        );
      },
    );
  },
);

// Naam pehle se ho to us ki id, warna naya record
const saveName = async (con, table, name) => {
  const sql = `INSERT INTO ${table}(name) VALUES (?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`;
  const result = await query(con, sql, [
    name.trim(),
  ]);
  return result.insertId;
};

// Create /InsertAdd / Update student aur project
app.post(
  "/api/students",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    const con = mysql.createConnection(config); // transaction ka apna connection
    try {
      await query(con, "START TRANSACTION");
      const { student = {}, project = {} } =
        req.body;
      let classId = null;
      let supervisorId = null;
      if (student.class_name?.trim())
        classId = await saveName(
          con,
          "classes",
          student.class_name,
        );
      if (
        student.supervisor_name?.trim() &&
        student.supervisor_assignment ===
          "assigned"
      )
        supervisorId = await saveName(
          con,
          "supervisors",
          student.supervisor_name,
        );

      const values = [
        ...studentFields.map(
          (f) => student[f] ?? null,
        ),
        classId,
        supervisorId,
      ];
      const columns = [
        ...studentFields,
        "class_id",
        "supervisor_id",
      ];
      let studentId = req.body.id;
      if (studentId) {
        const sql = `UPDATE students SET ${columns.map((f) => f + "=?").join(",")} WHERE id=?`;
        await query(con, sql, [
          ...values,
          studentId,
        ]);
      } else {
        const result = await query(
          con,
          `INSERT INTO students (${columns.join(",")}) VALUES (?)`,
          [values],
        );
        studentId = result.insertId;
      }

      const projectValues = projectFields.map(
        (f) => {
          if (
            f === "team_members" ||
            f === "technologies"
          )
            return JSON.stringify(
              project[f] ?? [],
            );
          return project[f] ?? null;
        },
      );
      const old = await query(
        con,
        "SELECT id FROM projects WHERE student_id=? LIMIT 1",
        [studentId],
      );
      if (old.length) {
        const sql = `UPDATE projects SET ${projectFields.map((f) => f + "=?").join(",")} WHERE id=?`;
        await query(con, sql, [
          ...projectValues,
          old[0].id,
        ]);
      } else {
        const sql = `INSERT INTO projects (student_id,${projectFields.join(",")}) VALUES (?)`;
        await query(con, sql, [
          [studentId, ...projectValues],
        ]);
      }
      await query(con, "COMMIT");
      return res.json({ id: studentId });
    } catch (err) {
      con.query("ROLLBACK", () => {});
      return fail(res, err);
    } finally {
      con.end();
    }
  },
);

app.patch(
  "/api/students/:id/supervisor",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      let supervisorId = null;
      if (
        req.body.assignment === "assigned" &&
        req.body.name?.trim()
      )
        supervisorId = await saveName(
          db,
          "supervisors",
          req.body.name,
        );
      await query(
        db,
        "UPDATE students SET supervisor_id=? WHERE id=?",
        [supervisorId, req.params.id],
      );
      return res.json({ id: req.params.id });
    } catch (err) {
      return fail(res, err);
    }
  },
);

//delete chk krta h /Delete 
app.delete(
  "/api/students/:id",
  requireAuth,
  requireAdmin,
  (req, res) => {
    db.query(
      "DELETE FROM students WHERE id=?",
      [req.params.id],
      (err) => {
        if (err) return fail(res, err);
        return res.json({ id: req.params.id });
      },
    );
  },
);

// ---------- Avatar upload ----------
const uploadDirectory = path.resolve(
  __dirname,
  "uploads",
);
fs.mkdirSync(uploadDirectory, {
  recursive: true,
});

const storage = multer.diskStorage({
  destination: uploadDirectory,
  filename: (req, file, cb) =>
    cb(
      null,
      `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`,
    ),
});
const upload = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    cb(
      null,
      [
        "image/jpeg",
        "image/png",
        "image/webp",
      ].includes(file.mimetype),
    ),
});

app.post(
  "/api/upload/avatar",
  requireAuth,
  requireAdmin,
  upload.single("avatar"),
  (req, res) => {
    if (!req.file)
      return res.status(400).json({
        message:
          "Choose a JPG, PNG or WebP image (max 3 MB).",
      });
    const base =
      process.env.API_PUBLIC_URL ||
      "http://localhost:8080";
    return res.json({
      path: req.file.filename,
      url: `${base}/uploads/${req.file.filename}`,
    });
  },
);

// ---------- Profiles ----------
app.get(
  "/api/profiles",
  requireAuth,
  requireAdmin,
  (req, res) => {
    const sql =
      "SELECT id,email,full_name,role,avatar_url,avatar_path FROM profiles ORDER BY email";
    db.query(sql, (err, data) => {
      if (err) return fail(res, err);
      return res.json(data);
    });
  },
);

app.patch(
  "/api/profiles/:id",
  requireAuth,
  requireAdmin,
  (req, res) => {
    const {
      fullName,
      role,
      avatarUrl,
      avatarPath,
    } = req.body;
    if (!["admin", "user"].includes(role))
      return res
        .status(400)
        .json({ message: "Invalid role." });
    const sql =
      "UPDATE profiles SET full_name=?,role=?,avatar_url=?,avatar_path=? WHERE id=?";
    db.query(
      sql,
      [
        fullName,
        role,
        avatarUrl,
        avatarPath,
        req.params.id,
      ],
      (err) => {
        if (err) return fail(res, err);
        return res.json({ id: req.params.id });
      },
    );
  },
);

app.delete(
  "/api/profiles/:id",
  requireAuth,
  requireAdmin,
  (req, res) => {
    if (
      String(req.user.id) ===
      String(req.params.id)
    )
      return res.status(400).json({
        message:
          "You cannot delete your own account.",
      });
    db.query(
      "DELETE FROM profiles WHERE id=?",
      [req.params.id],
      (err) => {
        if (err) return fail(res, err);
        return res.json({ id: req.params.id });
      },
    );
  },
);

// ---------- Institution ----------
app.get(
  "/api/institution",
  requireAuth,
  (req, res) => {
    db.query(
      "SELECT university_name,campus_name FROM institution_settings WHERE id=1",
      (err, data) => {
        if (err) return fail(res, err);
        return res.json(
          data[0] || {
            university_name:
              "The Islamia University Of Bhawalpur",
            campus_name:
              "Baghdadul - Jaded Campus",
          },
        );
      },
    );
  },
);

app.put(
  "/api/institution",
  requireAuth,
  requireAdmin,
  (req, res) => {
    const universityName =
      req.body.universityName?.trim();
    const campusName =
      req.body.campusName?.trim();
    if (
      !universityName ||
      !campusName ||
      universityName.length > 160 ||
      campusName.length > 160
    )
      return res.status(400).json({
        message:
          "University and campus names must be between 2 and 160 characters.",
      });
    const sql =
      "UPDATE institution_settings SET university_name=?,campus_name=? WHERE id=1";
    db.query(
      sql,
      [universityName, campusName],
      (err) => {
        if (err) return fail(res, err);
        return res.json({
          universityName,
          campusName,
        });
      },
    );
  },
);

// Upload jaisi baqi ghaltiyan bhi JSON mein
app.use((err, req, res, next) =>
  fail(res, err),
);

app.listen(process.env.PORT || 8080, () => {
  console.log(
    "server listening on port " +
      (process.env.PORT || 8080),
  );
});
