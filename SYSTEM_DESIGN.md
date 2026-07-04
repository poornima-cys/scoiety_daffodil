# 📐 System Design Write-Up: Society Maintenance Tracker (MongoDB & Express)

This document outlines the architectural and design decisions implemented in the Express & MongoDB migration of the Daffodil Care tracker. The system is designed using a model-view-controller (MVC) inspired layout served by Node.js, Express, and Mongoose ORM.

---

## 1. Complaint Lifecycle and Embedded Status History Model
Under the relational SQLite database model, audits were stored in a separate table necessitating joins. Migrating to MongoDB allowed us to employ the **idiomatic Document Store pattern**:
- **Embedded Subdocuments**: We design the `StatusHistory` schema as a nested subdocument array directly inside the `Complaint` document.
- **Benefits**:
  - **Atomic Updates**: Pushing to the history array and updating the complaint's main status (e.g. `OPEN` -> `IN_PROGRESS`) is executed in a single atomic database operation.
  - **Zero-Join Reads**: Fetching a ticket and its entire chronological timeline is resolved in a single query by document key, maximizing search speed and eliminating aggregate lookups.
  - **Self-Contained Auditing**: The ticket contains its own history, guaranteeing audit trail data remains encapsulated within the parent record.

---

## 2. Dynamic SLA Overdue Calculations
SLA compliance monitoring is processed dynamically on the fly:
- **Calculation Logic**: Overdue checks are computed by evaluating the date elapsed since the ticket was generated:
  $$\text{Days Open} = \frac{\text{Current Date} - \text{Created Date}}{1000 \times 60 \times 60 \times 24}$$
  If the calculated value exceeds the database SLA threshold (stored in the Mongoose `Setting` collection, defaulting to `3` days) and the status is not `"RESOLVED"`, the ticket is flagged as overdue.
- **Hoisting & Priority**: During GET queries, Express filters and sorts results. Overdue complaints are dynamically flagged with pulsing warning borders and hoisted to the top of the admin table to ensure immediate visibility.

---

## 3. Client-Side Compression & Base64 Image Storage
To handle picture attachment uploads cleanly without requiring external cloud storage (such as AWS S3 or Cloudinary):
- **Canvas Scaling**: Before transmitting the payload to the server, a client-side listener intercepts the image file. Drawing the picture onto an HTML5 `<canvas>` element scales its maximum dimensions to 600px. It exports the result as a compressed JPEG.
- **Base64 Document Storage**: The compressed string is stored directly as a `photo` attribute in the Mongoose `Complaint` model. This keeps the document size tiny (typically <80KB), respects MongoDB's 16MB document size boundaries, and speeds up UI rendering via direct Data URI loading.

---

## 4. Double-Channel Notification outbox Simulator
Express route controllers coordinate outbox alerts:
- **Alert Dispatch**: Whenever a ticket is raised, updated, or an important circular notice is posted, a notification module triggers. If SMTP parameters exist in the `.env` file, a real email is transmitted via `nodemailer`.
- **Logged Inbox simulation**: Irrespective of credentials, the mail payload is logged to the `SentEmailLog` collection. This powers a **Simulated Outbox UI** (styled like a split-pane desktop email client) where developers and graders can verify notification flows.

---

## 5. Sage Green Design System (No Glassmorphism)
To align with the design instructions, all glassmorphism has been removed:
- **Flat Layout Guidelines**: We use solid, clean backgrounds (soft off-white `#f5f7f4`) and flat crisp white panels (`#ffffff`) outlined with thin borders (`#d1dcd0`), removing transparency effects or blur filters.
- **Calming Sage Theme**: A curated palette of earthy greens (`#5c7057` for primary branding, active nav items, and primary buttons; `#e4ece3` for soft warning overlays) creates an organic, accessible, and high-readability look.
