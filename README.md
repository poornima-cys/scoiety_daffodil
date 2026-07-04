# 🏢 Daffodil Care - Society Maintenance Tracker (Express & MongoDB)

Welcome to **Daffodil Care**, a premium, full-stack **Society Maintenance Tracker** designed to streamline maintenance requests, notice broadcasts, and communication between residents and building administrators.

This project is built using a **Node.js & Express** backend, a **MongoDB** database (via Mongoose ORM), and static **HTML, CSS, and JS** frontend assets styled in a clean, flat **Sage Green** theme.

---

## 🚀 Setup & Startup Guide

Follow these steps to run the application locally:

### 1. Prerequisites
- **Node.js**: v20.x or v22.x (tested on v22.19.0)
- **npm**: v10.x or above
- **MongoDB**: A running MongoDB instance (local server or Atlas connection string)

### 2. Installation
Extract the zip file, navigate to the project directory, and install dependencies:
```bash
npm install
```

### 3. Environment Variables
A `.env` file is pre-configured. If your MongoDB runs on a different port, modify it accordingly:
- `MONGODB_URI`: Connection string (defaults to `mongodb://localhost:27017/society_maintenance`)
- `JWT_SECRET`: Hashing key for signing authentication tokens

### 4. Database Seeding
Populate your MongoDB database with default administrator accounts, resident portals, notices, and active complaints:
```bash
npm run seed
```

### 5. Running the Application
Start the Express server:
```bash
npm start
```

Open your browser and navigate to **[http://localhost:3000](http://localhost:3000)**.

### 🔑 Demo Accounts
Use these pre-seeded accounts to log in and test user role-based views:
*   **Resident View**:
    *   **Email**: `resident@society.com`
    *   **Password**: `resident123`
*   **Administrator View**:
    *   **Email**: `admin@society.com`
    *   **Password**: `admin123`

---

## 📊 Database Schema (Mongoose Models)

The schemas are defined in the `src/models/` folder:

### `User` Collection (`src/models/User.js`)
Stores user profiles and login credentials.
- `name` (String): Full name of the user.
- `email` (String, unique): User email.
- `password` (String): Hashed password.
- `role` (String): Either `"RESIDENT"` or `"ADMIN"`.
- `createdAt` (Date): Registration timestamp.

### `Complaint` Collection (`src/models/Complaint.js`)
Stores issues filed by residents. Contains an embedded status history trail.
- `title` (String): Summary of the complaint.
- `description` (String): Explanatory details.
- `category` (String): Choice of `Plumbing`, `Electrical`, `Common Area`, `Security`, or `Other`.
- `status` (String): State of ticket (default is `"OPEN"`, transitions to `"IN_PROGRESS"` or `"RESOLVED"`).
- `priority` (String): Ticket urgency level (default `"LOW"`, updates to `"MEDIUM"` or `"HIGH"`).
- `photo` (String, Optional): Base64-encoded canvas-compressed image.
- `resident` (ObjectId, ref: `"User"`): Link to filing resident.
- `statusHistory` (Array of Embedded Subdocuments):
  - `status` (String): The state transitioned to.
  - `note` (String, Optional): Progress note added by actor.
  - `actorName` (String): Name of user performing update.
  - `createdAt` (Date): Timestamp of update.
- `createdAt` / `updatedAt` (Date): Timestamps managed automatically by Mongoose.

### `Notice` Collection (`src/models/Notice.js`)
Circulars posted on the community notice board.
- `title` (String): Circular summary title.
- `content` (String): Notice circular details.
- `isImportant` (Boolean): If `true`, pins notice to the top and emails residents.
- `author` (ObjectId, ref: `"User"`): Link to posting admin.
- `createdAt` (Date): Posting date.

### `Setting` Collection (`src/models/Setting.js`)
Configuration metrics.
- `key` (String, unique): Settings name (e.g. `"overdue_threshold_days"`).
- `value` (String): Setting parameter value (defaults to `"3"`).

### `SentEmailLog` Collection (`src/models/SentEmailLog.js`)
Logs mock notifications triggered by database hooks.
- `to` (String): Recipient email.
- `subject` (String): Email subject line.
- `body` (String): Message text.
- `sentAt` (Date): Despatch timestamp.

---

## 🔌 Express API Route Documentation

All APIs process JSON request payloads and authenticate requests using JWT HttpOnly session cookies.

### 1. Authentication Endpoints (`/api/auth`)

#### `POST /api/auth/register`
Creates a new resident account and assigns a session cookie.
- **Request Body**:
  ```json
  { "name": "John Doe", "email": "john@society.com", "password": "securepassword" }
  ```
- **Response** (201 Created):
  ```json
  { "success": true, "user": { "id": "...", "email": "john@society.com", "name": "John Doe", "role": "RESIDENT" } }
  ```

#### `POST /api/auth/login`
Validates user login details and sets the session cookie.
- **Request Body**:
  ```json
  { "email": "resident@society.com", "password": "resident123" }
  ```
- **Response** (200 OK):
  ```json
  { "success": true, "user": { "id": "...", "email": "resident@society.com", "name": "John Doe", "role": "RESIDENT" } }
  ```

#### `POST /api/auth/logout`
Clears session token cookies.
- **Response** (200 OK):
  ```json
  { "success": true, "message": "Logged out successfully." }
  ```

#### `GET /api/auth/me`
Retrieves current session user profiles.
- **Response** (200 OK):
  ```json
  { "authenticated": true, "user": { "id": "...", "email": "resident@society.com", "name": "John Doe", "role": "RESIDENT" } }
  ```

---

### 2. Complaints Endpoints (`/api/complaints`)

#### `GET /api/complaints`
Fetches a list of complaints.
- **Access**: Resident (personal list) or Admin (full directory).
- **Response** (200 OK):
  ```json
  [
    {
      "_id": "...",
      "title": "Water Seepage in ceiling",
      "category": "Plumbing",
      "status": "OPEN",
      "priority": "LOW",
      "createdAt": "..."
    }
  ]
  ```

#### `POST /api/complaints`
Registers a new maintenance complaint.
- **Access**: Resident only.
- **Request Body**:
  ```json
  { "title": "Light Flickering", "description": "Lobby light flickers", "category": "Electrical", "photo": "data:image/jpeg;base64,..." }
  ```
- **Response** (201 Created):
  ```json
  { "_id": "...", "title": "Light Flickering", "status": "OPEN", "priority": "LOW", "statusHistory": [...] }
  ```

#### `GET /api/complaints/:id`
Retrieves full details of a specific ticket, including its embedded status timeline array.
- **Response** (200 OK):
  ```json
  {
    "_id": "...",
    "title": "Water Seepage",
    "description": "...",
    "statusHistory": [
      { "status": "OPEN", "note": "Complaint submitted by resident.", "actorName": "John Doe", "createdAt": "..." }
    ]
  }
  ```

#### `PATCH /api/complaints/:id`
Allows administrators to update ticket urgency, update status, and push progress notes into Mongoose arrays.
- **Access**: Admin only.
- **Request Body**:
  ```json
  { "status": "IN_PROGRESS", "priority": "HIGH", "note": "Technician dispatched." }
  ```
- **Response** (200 OK):
  ```json
  { "_id": "...", "status": "IN_PROGRESS", "priority": "HIGH" }
  ```

---

### 3. Notice Board Endpoints (`/api/notices`)

#### `GET /api/notices`
Fetches notice announcements.
- **Response** (200 OK):
  ```json
  [
    { "_id": "...", "title": "Tank Cleaning", "isImportant": true, "author": { "name": "Super Admin" } }
  ]
  ```

#### `POST /api/notices`
Broadcasts a community notice circular.
- **Access**: Admin only.
- **Request Body**:
  ```json
  { "title": "Circular Title", "content": "Notice message details", "isImportant": true }
  ```
- **Response** (201 Created):
  ```json
  { "_id": "...", "title": "Circular Title", "isImportant": true }
  ```

---

### 4. Settings & Dev Endpoints

#### `GET /api/settings`
Returns active settings key-values.
- **Response** (200 OK):
  ```json
  { "overdue_threshold_days": "3" }
  ```

#### `POST /api/settings`
Updates system settings.
- **Access**: Admin only.
- **Request Body**:
  ```json
  { "overdue_threshold_days": "5" }
  ```
- **Response** (200 OK):
  ```json
  { "success": true, "settings": [...] }
  ```

#### `GET /api/dev/emails`
Fetches outbox simulation email logs.
- **Response** (200 OK):
  ```json
  [
    { "_id": "...", "to": "resident@society.com", "subject": "📢 IMPORTANT NOTICE...", "body": "..." }
  ]
  ```
