# SSMS: sir ke tareeqe se (React + Node + MySQL, XAMPP)

## 1. Database (phpMyAdmin)
1. XAMPP Control Panel mein Apache aur MySQL ko Start karein.
2. http://localhost/phpmyadmin kholein.
3. Import tab > Choose File > database/schema.sql > Import (Go).
   (ssms_db database aur 5 tables khud ban jayenge.)

## 2. Backend (terminal 1)
    cd backend
    npm install
    npm run server
"server listening on port 8080" aana chahiye.
Check: http://localhost:8080/api/health

## 3. Frontend (terminal 2)
    cd frontend
    npm install
    npm run dev
http://localhost:5173 kholein.

## 4. Admin banana
Website par Signup karein, phir phpMyAdmin > ssms_db > SQL tab:
    UPDATE profiles SET role='admin' WHERE email='aap-ki-email';
Logout karke dobara Login karein.

Note: XAMPP mein user root hota hai aur password khali (backend/.env).
Agar aap ne password lagaya hai to DB_PASSWORD mein likhein.
