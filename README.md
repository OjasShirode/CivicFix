<div align="center">

# 🏙️ CivicFix

### **Report. Track. Resolve.**
*A Smart Civic Issue Reporting & Resolution Platform connecting citizens and municipal authorities.*

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Bootstrap](https://img.shields.io/badge/Bootstrap_5-7952B3?style=for-the-badge&logo=bootstrap&logoColor=white)
![Java](https://img.shields.io/badge/Java-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)

</div>

---

## 📌 Overview

**CivicFix** bridges the gap between everyday citizens and municipal administrators by replacing fragmented complaint processes with one organized, transparent portal.

Citizens can report public infrastructure issues—such as potholes, garbage accumulation, water leakage, broken streetlights, and drainage problems—with a photograph and location, receive a unique tracking ID (e.g., `CF-1001`), and follow live updates. Administrators can search, filter, assign responsible departments, update resolution statuses, add remarks, and view real-time analytics charts.

---

## ✨ Key Modules & Features

### 1. 🔐 Dual-Role Authentication
- Separate **Citizen** and **Admin** portals for both **Registration** and **Login** (`?role=citizen` / `?role=admin`).
- Firebase Email/Password authentication with password reset support.
- Role-based route guards (`requireRole`) restricting dashboards by user role.

### 2. 📢 Report an Issue
- Structured complaint submission with **Title**, **Category**, **Location** (with one-click area autofill), and **Description**.
- Supported categories:
  - `Road Damage / Potholes`
  - `Garbage Collection`
  - `Water Leakage`
  - `Streetlight Problems`
  - `Drainage Problems`
  - `Other Issues`
- Client-side compressed image upload (`<canvas>` JPEG compression) with live preview.
- Automatic sequential Complaint ID generation (`CF-1001`, `CF-1002`, ...) and initial `Submitted` status.

### 3. 👤 Citizen Dashboard
- Live summary counters: **Total**, **Pending**, **In Progress**, and **Resolved** complaints.
- Searchable **My Complaints** table with status badges and assigned departments.
- Detailed complaint tracking modal showing the uploaded photograph, admin remarks, and full progress history.
- Quick **Track ID** lookup and user profile overview.

### 4. 🛠️ Admin Control Panel
- Live overview of all reported complaints and registered citizens.
- Search complaints by ID (`CF-1001`) or title, and filter by **Category**, **Location**, and **Status**.
- **Manage Complaint** modal to inspect uploaded photos, update status (`Submitted` → `Under Review` → `In Progress` → `Resolved`), assign departments, and post remarks:
  - `Road Maintenance Department`
  - `Sanitation Department`
  - `Water Supply Department`
  - `Electrical Department`
  - `Drainage & Sewerage Department`
  - `General Administration`

### 5. 📍 Live Complaint Tracking
- Public 4-stage timeline on the homepage (`Submitted` → `Under Review` → `In Progress` → `Resolved`) backed by Firebase `/tracking/{complaintId}` without exposing citizen personal details.

### 6. 📊 Reports & Analytics
- Interactive **Chart.js** visualizations inside the Admin Dashboard:
  - Complaints by **Category** (Doughnut chart)
  - Complaints by **Location** (Bar chart)
  - **Monthly Complaint Trend** (Bar chart)
  - Automatic **Top Reported Category** highlight

---

## 🔄 Workflow

```text
Citizen Registers / Logs In
        │
        ▼
Reports Issue (Title, Category, Location, Photo) ──▶ Generates ID (CF-1001)
        │
        ▼
Admin Reviews Complaint & Assigns Department
        │
        ▼
Admin Updates Status (Under Review → In Progress → Resolved) + Remarks
        │
        ▼
Citizen Tracks Live Progress on Homepage & Dashboard
```

---

## 🧰 Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | HTML5, CSS3, JavaScript (ES5/ES6), Bootstrap 5, Bootstrap Icons, Chart.js |
| **Backend** | Java (`HomeController` routes for Thymeleaf templates) |
| **Database & Auth** | Firebase Authentication, Firebase Realtime Database, Firebase Analytics |

---

## 📁 Project Structure

```text
civicfix/
├── database.rules.json
├── README.md
└── src/
    └── main/
        ├── java/com/civicfix/controller/
        │   └── HomeController.java
        └── resources/
            ├── static/
            │   ├── auth.css
            │   ├── auth.js
            │   ├── complaints.js
            │   ├── firebase-config.js
            │   ├── home.css
            │   └── home.js
            └── templates/
                ├── index.html
                ├── login.html
                ├── register.html
                ├── citizen-dashboard.html
                ├── admin-dashboard.html
                └── report-issue.html
```

---

## 🚀 Setup & Running Locally

### 1. Configure Firebase
1. In the [Firebase Console](https://console.firebase.google.com/), enable **Authentication → Sign-in method → Email/Password**.
2. Create a **Realtime Database** and update your project keys in `src/main/resources/static/firebase-config.js` if using your own Firebase project.
3. Open **Realtime Database → Rules**, paste the contents of [`database.rules.json`](database.rules.json), and click **Publish**.

### 2. Run the Application
- **Option A — Static / Live Server:** Open `src/main/resources/templates/index.html` with VS Code **Live Server** (or directly in a modern browser).
- **Option B — Spring Boot / Java:** Serve the templates via `HomeController.java` (`/`, `/login`, `/register`, `/citizen/dashboard`, `/citizen/report`, `/admin/dashboard`).

---

## 🔒 Security Rules Summary

Access control is enforced via [`database.rules.json`](database.rules.json):
- **`/users/{uid}`**: Users can write only their own profile (`citizen` or `admin`); admins can read all user profiles.
- **`/complaints`**: Citizens can query and read only their own complaints; admins can read and update all complaints.
- **`/tracking/{complaintId}`**: Publicly readable by complaint ID for status tracking without exposing citizen contact info.

---

<div align="center">

*CivicFix — Demonstration project built for transparent civic issue reporting and resolution.*

</div>
