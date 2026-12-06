# YOUCARE / MEDIFLOW — INTEGRATED HEALTHCARE SERVICE COORDINATION PLATFORM

Build a complete, functional, full-stack Hospital Queue, Diagnostic Services, and Patient Flow Management Platform named YouCare / MediFlow in my workspace.

This is a Web Technologies semester project for the Department of Computer Science, Air University, Islamabad.

The application is an integrated healthcare service coordination platform focused on managing patient flow across registration, consultation, diagnostic services, and billing.

## MANDATORY PROJECT FEATURES

The completed application must include:

1. Patient and healthcare staff registration.
2. Doctor availability and appointment management.
3. Token generation and live queue management.
4. Diagnostic test booking and laboratory result records.
5. Patient service history.
6. Billing and payment management.
7. Department-wise patient flow dashboards.
8. Estimated waiting time and queue notifications.
9. AI-based patient waiting time prediction and service demand forecasting.

Execute every step automatically, including workspace initialization, backend scaffolding, frontend scaffolding, dependency installation, database configuration, entity creation, REST API implementation, frontend implementation, integration, testing, and final build verification.

Use the actual PostgreSQL database.

Do not create a static frontend prototype.

All forms, buttons, charts, patient queues, consultations, diagnostic services, staff registration, appointments, billing operations, and predictions must be functional.

Keep the source code simple, readable, organized, and easy to explain during a university viva.

Use fictional patient data only. This application is intended for local academic demonstration, not production clinical use.

---

# 0. MANDATORY TECHNOLOGY STACK AND SYLLABUS REQUIREMENTS

Implement the application primarily using technologies and programming concepts covered in Labs 01–15.

## Frontend

- HTML5
- CSS 3.0
- Bootstrap 5
- Bootstrap Grid
- Bootstrap Components
- Bootstrap Flex Utilities
- CSS Flexbox
- CSS Positioning
- CSS Display Properties
- CSS Pseudo-elements
- CSS Filters and Effects
- JavaScript ES6
- ReactJS
- JSX
- Functional Components
- Props
- Component State
- Reusable Components
- React Hooks
- useState
- useEffect
- useMemo
- useRef
- Custom React Hooks
- Context API
- Basic Redux
- React Redux
- React Router DOM
- Controlled Forms
- Native Fetch API
- Vite for React initialization

## Backend

- Node.js
- NestJS
- TypeScript required by NestJS
- REST APIs
- Modules
- Controllers
- Services
- Providers
- Dependency Injection
- DTOs
- Class Validator
- Class Transformer
- ValidationPipe
- Authentication
- Authorization
- Middleware
- Guards
- Pipes
- PostgreSQL
- TypeORM
- Entities
- Relationships
- Repositories

## JavaScript Concepts

Demonstrate these concepts naturally throughout the application:

- Variables and constants
- Objects
- Conditions
- Operators
- Loops
- for loops
- for...in
- for...of
- forEach
- Arrays
- Array methods
- Functions
- ES6 classes
- Arrow functions
- Destructuring
- Ternary operators
- Spread operator
- Rest parameters
- Modules
- Callbacks
- Promises
- Async/await
- Event handling
- Form validation
- Dynamic UI updates

## Development Tools

- Git
- GitHub
- npm
- Postman

## AI Implementation Requirement

Implement a basic linear regression prediction algorithm using native JavaScript.

Use historical patient records from PostgreSQL to train simple prediction models.

Implement mathematical calculations manually using:

- Arrays
- Loops
- Functions
- Conditions
- map()
- filter()
- reduce()
- Arithmetic operators

Do not install machine learning libraries.

Linear regression is the only additional machine learning algorithm required because AI-based prediction is an official project requirement.

## Prohibited Technologies

Do not use:

- Axios
- Redux Toolkit
- Recharts
- Lucide React
- Tailwind CSS
- Material UI
- Next.js
- Firebase
- Supabase
- MongoDB
- JWT packages
- Passport
- Bcrypt
- Multer
- QR code libraries
- Socket.IO
- WebSockets
- Redis
- Docker
- Python
- TensorFlow
- PyTorch
- External AI APIs
- OpenAI API
- External payment gateways
- Advanced database migration systems
- Additional automated testing frameworks

Use Node.js built-in crypto functions only where necessary for password hashing and secure random authentication tokens.

Do not introduce unnecessary packages or complex architecture.

---

# 1. WORKSPACE INITIALIZATION AND DEPENDENCIES

Create the root folder:

`hospital-platform/`

The project structure must contain:

- hospital-platform/backend/
- hospital-platform/frontend/
- hospital-platform/README.md
- hospital-platform/PROJECT_SPEC.md
- hospital-platform/PROGRESS.md
- hospital-platform/.gitignore

Inspect the current workspace before creating applications.

If the backend or frontend already exists, inspect and continue the existing implementation.

Do not scaffold duplicate applications or overwrite working code unnecessarily.

## 1.1 Backend Initialization

From the project root, execute:

`npx @nestjs/cli new backend --package-manager npm --skip-git`

Navigate to backend:

`cd backend`

Install required dependencies:

`npm install @nestjs/typeorm typeorm pg class-validator class-transformer`

Use the standard NestJS project structure.

Create controllers, services, entities, DTOs, guards, middleware, and the prediction service.

## 1.2 Frontend Initialization

From the project root, execute:

`npm create vite@latest frontend -- --template react`

Navigate to frontend:

`cd frontend`

Install dependencies:

`npm install bootstrap react-router-dom redux react-redux`

Use React JavaScript and JSX.

Do not use frontend TypeScript.

Import Bootstrap CSS in:

`frontend/src/main.jsx`

Import the Bootstrap JavaScript bundle where necessary.

Create custom CSS in:

`frontend/src/styles/theme.css`

## 1.3 Git Initialization

Initialize Git in the project root:

`git init`

Create .gitignore containing:

- node_modules/
- dist/
- .env
- Temporary files

Create meaningful Git commits after completing major development phases.

Include GitHub repository creation and push instructions in README.md.

Do not publish database credentials or private patient information.

---

# 2. POSTGRESQL DATABASE CONFIGURATION AND TYPEORM ENTITIES

## 2.1 PostgreSQL Configuration

Configure PostgreSQL in:

`backend/src/app.module.ts`

Use the following local database configuration:

- Host: localhost
- Port: 5432
- Username: postgres
- Password: YOUR_POSTGRES_PASSWORD
- Database: hospital_db
- synchronize: true
- autoLoadEntities: true

Create backend/.env with the following values:

DB_HOST=localhost

DB_PORT=5432

DB_USERNAME=postgres

DB_PASSWORD=YOUR_POSTGRES_PASSWORD

DB_DATABASE=hospital_db

PORT=3000

FRONTEND_URL=http://localhost:5173

NODE_ENV=development

Load environment variables using built-in Node.js environment variable support.

Use a compatible Node.js version.

Configure TypeORM using TypeOrmModule.forRoot().

Create hospital_db if it does not exist and the PostgreSQL user has permission.

If manual database creation is required, provide:

`CREATE DATABASE hospital_db;`

Do not delete existing databases or records.

Use synchronize: true only for local academic development.

Create .env.example with placeholder credentials.

Keep the actual database password only in the local .env file.

## 2.2 TypeORM Entities

Create:

`backend/src/entities/hospital.entities.ts`

Create exactly five main database entities.

### ENTITY 1 — USER

Fields:

- id: UUID primary key
- fullName: string
- email: unique string
- passwordHash: string
- passwordSalt: string
- role: enum
- department: nullable string
- roomNumber: nullable string
- consultationFee: decimal, default 2000
- dutyStatus: string, default on_duty
- createdAt: CreateDateColumn

Role enum:

- admin
- receptionist
- doctor
- lab_tech
- billing_clerk

Duty status values:

- on_duty
- on_break
- off_duty

Relationship:

`@OneToMany(() => Visit, (visit) => visit.doctor)`

visits: Visit[]

Never expose passwordHash or passwordSalt in API responses.

### ENTITY 2 — PATIENT

Fields:

- id: UUID primary key
- mrnNumber: unique string
- fullName: string
- age: integer
- gender: string
- phone: string
- createdAt: CreateDateColumn

Example MRN:

MRN-2026-0001

Relationship:

`@OneToMany(() => Visit, (visit) => visit.patient)`

visits: Visit[]

### ENTITY 3 — VISIT

Fields:

- id: UUID primary key
- tokenNumber: unique string
- trackingToken: unique random string
- priority: enum, default walk_in
- currentStage: enum, default waiting_opd
- appointmentSlot: nullable timestamp
- clinicalNotes: nullable text
- prescription: nullable text
- createdAt: CreateDateColumn
- checkedInAt: nullable timestamp
- calledAt: nullable timestamp
- consultationCompletedAt: nullable timestamp
- consultationStartedAt: nullable timestamp
- totalConsultationMinutes: integer, default 0
- dischargedAt: nullable timestamp

Token example:

OPD-101

Priority enum:

- emergency
- priority
- appointment
- walk_in

Current stage enum:

- scheduled
- waiting_opd
- in_consultation
- waiting_diagnostics
- results_ready
- pending_billing
- discharged
- cancelled

Relationships:

`@ManyToOne(() => Patient, { eager: true })`

patient: Patient

`@ManyToOne(() => User, { eager: true })`

doctor: User

`@OneToMany(() => DiagnosticOrder, (o) => o.visit, { eager: true })`

diagnosticOrders: DiagnosticOrder[]

`@OneToOne(() => Invoice, (i) => i.visit, { eager: true })`

invoice: Invoice

Use checkedInAt to record actual patient arrival.

Use calledAt to record the first consultation call.

Use consultationStartedAt and totalConsultationMinutes to calculate actual consultation duration without including time spent waiting for diagnostic tests.

Scheduled appointments must have checkedInAt = null until arrival confirmation.

### ENTITY 4 — DIAGNOSTIC ORDER

Fields:

- id: UUID primary key
- testName: string
- category: string
- price: decimal
- status: string, default ordered
- reportText: nullable text
- orderedAt: CreateDateColumn
- sampleCollectedAt: nullable timestamp
- completedAt: nullable timestamp

Categories:

- pathology
- radiology

Statuses:

- ordered
- sample_collected
- completed

Relationship:

`@ManyToOne(() => Visit, (v) => v.diagnosticOrders, { onDelete: 'CASCADE' })`

visit: Visit

Store diagnostic reports as text in PostgreSQL.

Do not implement PDF uploads.

### ENTITY 5 — INVOICE

Fields:

- id: UUID primary key
- invoiceNumber: unique string
- items: JSONB array, default []
- subtotal: decimal
- discount: decimal, default 0
- totalAmount: decimal
- paymentStatus: string, default unpaid
- paymentMethod: nullable string
- createdAt: CreateDateColumn
- paidAt: nullable timestamp

Invoice items contain:

- description: string
- amount: number

Payment statuses:

- unpaid
- paid

Payment methods:

- cash
- card
- online

Relationship:

`@OneToOne(() => Visit, (v) => v.invoice, { onDelete: 'CASCADE' })`

`@JoinColumn()`

visit: Visit

Payment methods record demonstration payments only.

Do not integrate real payment gateways.

## 2.3 TypeORM Requirements

Use:

- @Entity()
- @PrimaryGeneratedColumn()
- @Column()
- @CreateDateColumn()
- @OneToMany()
- @ManyToOne()
- @OneToOne()
- @JoinColumn()
- TypeOrmModule.forRoot()
- TypeOrmModule.forFeature()
- @InjectRepository()
- Repository methods

Use repository methods including:

- find()
- findOne()
- create()
- save()
- update()
- count()

Use unique database constraints for:

- Emails
- MRN numbers
- OPD tokens
- Invoice numbers
- Tracking identifiers

Handle duplicate identifier conflicts correctly.

Use simple TypeORM transactions where multiple related database operations must succeed together.

Convert PostgreSQL decimal values correctly before performing JavaScript arithmetic.

Do not create additional AuditLog, VisitStageEvent, or machine learning entities.

Use the existing five entities for the complete application.

---

# 3. BACKEND INITIALIZATION, AUTHENTICATION AND ROLE GUARDS

## 3.1 Backend File Structure

Create:

- backend/src/main.ts
- backend/src/app.module.ts
- backend/src/entities/hospital.entities.ts
- backend/src/hospital.controller.ts
- backend/src/hospital.service.ts
- backend/src/auth.service.ts
- backend/src/prediction.service.ts
- backend/src/guards/auth.guard.ts
- backend/src/guards/admin.guard.ts
- backend/src/guards/roles.guard.ts
- backend/src/dto/
- backend/src/middleware/

Use HospitalController for REST API endpoints.

Use HospitalService for hospital workflow logic.

Use AuthService for authentication and staff registration.

Use PredictionService for JavaScript linear regression and statistical predictions.

Use NestJS Dependency Injection to inject services and TypeORM repositories.

Keep business logic inside services.

Do not place all business logic inside controllers.

## 3.2 Main Application Configuration

In backend/src/main.ts:

- Set global API prefix to api.
- Enable CORS for http://localhost:5173.
- Listen on port 3000.
- Enable global ValidationPipe.
- Enable whitelist.
- Enable transform.

Use class-validator and class-transformer in DTOs.

Create basic request logging middleware.

Do not log passwords, authentication tokens, or private clinical information.

## 3.3 Authentication

Implement simple session-based authentication.

Use Node.js built-in crypto module:

- scrypt for password hashing
- Random salt for each password
- randomBytes for secure session tokens
- timingSafeEqual for password comparison

Never store plaintext passwords.

Store active sessions in a server-side JavaScript Map.

Each session contains:

- User ID
- Expiration time

Use eight-hour session expiration.

The frontend sends:

`Authorization: Bearer SESSION_TOKEN`

Implement AuthGuard to validate sessions.

Implement AdminGuard to verify:

`req.user.role === 'admin'`

Implement RolesGuard for role-based endpoint restrictions.

Remove the active session when a user logs out.

In-memory sessions expire when the backend restarts.

Do not use JWT, Passport, OAuth, or external authentication services.

## 3.4 Role Permissions

### Admin

- Dashboard
- Healthcare staff registration
- Staff management
- Patient queue
- Appointment management
- Consultation
- Diagnostics
- Billing
- Patient history
- AI predictions

### Receptionist

- Patient registration
- Patient search
- Appointment booking
- Appointment rescheduling
- Appointment cancellation
- Appointment arrival confirmation
- Patient queue
- Authorized patient history

### Doctor

- Own assigned patients
- Duty status
- Consultation
- Clinical notes
- Prescriptions
- Diagnostic test ordering
- Diagnostic results
- Authorized patient history

### Lab Technician

- Diagnostic worklist
- Sample collection
- Diagnostic result entry
- Diagnostic completion

### Billing Clerk

- Pending invoices
- Discount calculation
- Payment confirmation
- Printable receipts
- Authorized patient billing history

Enforce role permissions on backend endpoints.

Do not rely only on frontend navigation restrictions.

---

# 4. COMPLETE REST API IMPLEMENTATION

## API 1 — DEMO STAFF ACCOUNT SEEDING

`POST /api/auth/seed`

Create six development-only staff accounts.

Default demo password:

123456

### Admin

- Email: admin@mediflow.com
- Name: Selena Vance
- Role: admin
- Department: Hospital Director

### Doctor 1

- Email: doctor@mediflow.com
- Name: Dr. Leslie Alexander
- Role: doctor
- Department: General OPD
- Room: Room 3
- Consultation Fee: Rs. 2000

### Doctor 2

- Email: cardio@mediflow.com
- Name: Dr. Savannah Nguyen
- Role: doctor
- Department: Cardiology
- Room: Room 5
- Consultation Fee: Rs. 3000

### Receptionist

- Email: reception@mediflow.com
- Name: Darlene Robertson
- Role: receptionist
- Department: Front Desk

### Lab Technician

- Email: lab@mediflow.com
- Name: Tech. Cameron Williamson
- Role: lab_tech
- Department: Diagnostics

### Billing Clerk

- Email: billing@mediflow.com
- Name: Bilal Cashier
- Role: billing_clerk
- Department: Billing

Hash all passwords before saving.

Do not create duplicate accounts.

Enable account seeding only in local development mode.

## API 2 — LOGIN, LOGOUT AND PROFILE

`POST /api/auth/login`

Accept:

- email
- password

Verify credentials.

Generate a secure random session token.

Return:

- access_token
- user

Return only safe user information.

Implement:

`GET /api/auth/me`

Return the authenticated user's profile.

Implement:

`POST /api/auth/logout`

Remove the current session.

## API 3 — HEALTHCARE STAFF REGISTRATION AND MANAGEMENT

`POST /api/staff/register`

Admin access only.

Accept:

- fullName
- email
- password
- role
- department
- roomNumber
- consultationFee

Allow admin to register:

- Doctors
- Receptionists
- Lab technicians
- Billing clerks

Do not allow public staff registration.

Validate:

- Required fields
- Email format
- Unique email
- Password length of at least eight characters for newly registered staff
- Valid staff role
- Department
- Room number for doctors
- Non-negative consultation fee

For doctor registration:

- Require department.
- Require room number.
- Require consultation fee.
- Set dutyStatus to on_duty.

For non-doctor staff:

- Doctor-specific fields may remain null or unused.

Hash passwords before saving.

Save staff in the existing User entity.

Newly registered staff must be able to log in immediately and access their assigned role-specific portal.

Implement:

`GET /api/staff`

Admin access only.

Return registered staff with:

- ID
- Full name
- Email
- Role
- Department
- Room number
- Duty status
- Consultation fee where applicable

Implement:

`PATCH /api/staff/:id`

Admin access only.

Allow updating:

- Full name
- Department
- Room number
- Consultation fee

Do not return password hashes or salts.

Do not add a separate staff entity.

## API 4 — DOCTOR AVAILABILITY

`GET /api/doctors`

Return:

- Doctor ID
- Full name
- Department
- Room number
- Consultation fee
- Duty status

Include newly registered doctors automatically.

Implement:

`PATCH /api/doctors/:id/duty`

Accept:

- on_duty
- on_break
- off_duty

Doctors may update only their own duty status.

Admin may update any doctor's duty status.

Off-duty doctors cannot receive new patient assignments.

Doctors on break or off duty cannot call new patients.

## API 5 — PATIENT SEARCH

`GET /api/patients/search?query=value`

Search existing patients by:

- MRN
- Phone number

Return authorized patient information.

Allow receptionists to select an existing patient.

If multiple patients share a phone number, return matching records and allow selection of the correct patient.

Do not automatically merge different patients based only on phone number.

## API 6 — PATIENT REGISTRATION AND TOKEN GENERATION

`POST /api/visits/checkin`

Accept:

- patientId, if selecting an existing patient
- fullName
- age
- gender
- phone
- doctorId
- priority
- appointmentSlot

Workflow:

1. Validate patient information.
2. Select an existing patient or register a new patient.
3. Generate a unique MRN for new patients.
4. Generate a sequential OPD token.
5. Generate a private random tracking identifier.
6. Assign the selected doctor.
7. Create the Visit.
8. Automatically create an unpaid Invoice containing the consultation fee.

MRN examples:

- MRN-2026-0001
- MRN-2026-0002

Token examples:

- OPD-101
- OPD-102
- OPD-103

Invoice examples:

- INV-2026-0001
- INV-2026-0002

If appointmentSlot is provided:

- currentStage = scheduled
- checkedInAt = null

Otherwise:

- currentStage = waiting_opd
- checkedInAt = current date and time

Prevent new assignments to off-duty doctors.

Validate appointment dates and times.

Prevent duplicate appointment slots for the same doctor.

Return:

- Patient MRN
- OPD token
- Assigned doctor
- Room number
- Consultation fee
- Current stage
- Appointment information
- Private patient tracking link

## API 7 — COMPLETE APPOINTMENT MANAGEMENT

Implement:

`GET /api/visits/appointments`

Return scheduled appointments.

Support filtering by:

- Doctor
- Date
- Appointment status

Include:

- Patient name
- MRN
- OPD token
- Assigned doctor
- Appointment date and time
- Current stage

Implement:

`PATCH /api/visits/:id/activate`

Confirm patient arrival.

Change:

scheduled → waiting_opd

Set checkedInAt to current date and time.

Prevent duplicate activation.

Implement:

`PATCH /api/visits/:id/reschedule`

Accept:

- appointmentSlot

Allow rescheduling only when currentStage = scheduled.

Validate the new date and time.

Prevent duplicate doctor appointment slots.

Update the existing visit.

Preserve the original MRN, OPD token, tracking identifier, and invoice.

Implement:

`PATCH /api/visits/:id/cancel`

Allow cancellation of scheduled appointments and eligible waiting patients who have not started consultation.

Set currentStage = cancelled.

Do not delete the visit.

Remove cancelled visits from active queues.

Prevent cancellation of:

- Active consultations
- Visits with completed clinical services
- Paid visits
- Discharged visits

Exclude cancelled invoices from pending billing.

Cancelled appointments remain visible in authorized patient history.

## API 8 — LIVE PATIENT QUEUE

`GET /api/visits/queue`

Return active visits excluding:

- discharged
- cancelled

Use the original queue priority order:

1. Results Ready
2. Emergency
3. Priority
4. Arrived Appointment
5. Walk-in

Within the same priority level, sort by earliest checkedInAt.

Use JavaScript conditions and array sorting methods.

Scheduled appointments may appear in the reception list but must not enter the doctor's eligible consultation queue before arrival.

Doctors must receive only their assigned patients.

The priority ordering is for an academic queue demonstration and is not intended to represent real emergency medical triage.

## API 9 — CALL PATIENT

`PATCH /api/visits/:id/call`

Allow only:

- waiting_opd
- results_ready

Verify the assigned doctor.

Verify doctor duty status.

Prevent multiple active consultations for the same doctor.

Set:

- currentStage = in_consultation
- consultationStartedAt = current date and time

Set calledAt only on the first consultation call.

Implement:

`POST /api/doctors/:id/call-next`

Find the highest-ranked eligible patient.

Call that patient.

Return updated patient information.

Prevent duplicate calls.

Update the public TV display automatically through polling.

## API 10 — COMPLETE CONSULTATION

`PATCH /api/visits/:id/discharge`

Accept:

- clinicalNotes
- prescription

Verify that the patient is currently in consultation.

Save clinical notes and electronic prescription.

Calculate the elapsed consultation duration and add it to totalConsultationMinutes.

Set:

- consultationStartedAt = null
- currentStage = pending_billing
- consultationCompletedAt = current date and time

Prevent consultation completion if required diagnostic tests remain incomplete.

This endpoint sends the patient to billing.

Final discharge occurs only after payment.

## API 11 — DIAGNOSTIC TEST BOOKING

Implement:

`GET /api/diagnostics/catalog`

Return the predefined diagnostic catalog:

- CBC Blood Panel — Pathology — Rs. 1200
- Lipid & Liver Profile — Pathology — Rs. 2500
- Chest X-Ray Digital — Radiology — Rs. 1800
- MRI Brain Contrast — Radiology — Rs. 12000

Implement:

`POST /api/diagnostics/order/:visitId`

Accept:

- Selected diagnostic test identifiers
- Clinical notes
- Prescription

Workflow:

1. Verify the assigned doctor.
2. Verify that the patient is in consultation.
3. Validate selected diagnostic tests.
4. Create DiagnosticOrder records.
5. Save clinical notes and prescription.
6. Add the elapsed consultation duration to totalConsultationMinutes.
7. Append diagnostic charges to the existing Invoice.
8. Recalculate subtotal and totalAmount.
9. Set consultationStartedAt = null.
10. Set currentStage = waiting_diagnostics.

Calculate test prices on the backend using the predefined catalog.

Prevent repeated submissions from creating duplicate charges.

## API 12 — DIAGNOSTIC WORKLIST AND LABORATORY RESULTS

`GET /api/diagnostics/worklist`

Return diagnostic orders containing:

- Patient token
- Patient name
- Test name
- Category
- Assigned doctor
- Status
- Ordered time
- Report text where authorized

Implement:

`PATCH /api/diagnostics/:orderId/status`

Accept:

- status
- reportText

Status values:

- sample_collected
- completed

For pathology:

- Collect sample.
- Save sampleCollectedAt.
- Enter laboratory results.
- Mark completed.

For radiology:

- Enter diagnostic report.
- Mark completed.

Require reportText before completion.

Save reportText and completedAt in PostgreSQL.

When all diagnostic tests for a visit are completed:

- Automatically set currentStage = results_ready.
- Return the patient to the assigned doctor's queue.

Do not return the patient before all required diagnostic tests are completed.

## API 13 — BILLING AND PAYMENT MANAGEMENT

`GET /api/billing/pending`

Return visits with:

currentStage = pending_billing

Include:

- Patient information
- Invoice number
- Consultation fee
- Diagnostic charges
- Subtotal
- Discount
- Total amount
- Payment status

Implement:

`PATCH /api/billing/:visitId/pay`

Accept:

- discount
- paymentMethod

Workflow:

1. Verify the visit is pending billing.
2. Verify the invoice is unpaid.
3. Validate discount.
4. Calculate totalAmount = subtotal - discount.
5. Set paymentStatus = paid.
6. Save paymentMethod.
7. Set paidAt to current date and time.
8. Set visit.currentStage = discharged.
9. Set dischargedAt to current date and time.

Prevent duplicate payments.

Discount must not be negative or exceed subtotal.

Use backend calculations as the final source of invoice amounts.

Implement:

`GET /api/billing/:visitId/receipt`

Return confirmed payment and invoice details.

Allow authorized staff to retrieve previously paid receipts.

## API 14 — PATIENT SERVICE HISTORY

`GET /api/patients/:query/history`

Search by:

- MRN
- Phone number

Return chronological patient service history.

Include role-appropriate information:

- Patient profile
- Previous visits
- Appointment history
- Cancelled appointments
- Assigned doctors
- Clinical notes
- Prescriptions
- Diagnostic tests
- Laboratory results
- Invoice details
- Payment status
- Discharge date

If multiple patients share a phone number, allow staff to select the correct patient.

Receptionists must not receive private clinical notes or prescriptions.

Billing clerks must receive only necessary patient and billing information.

Doctors must access only patients they are authorized to treat.

## API 15 — PUBLIC PATIENT TRACKER

`GET /api/track/:trackingToken`

Use the private random tracking identifier.

Return:

- OPD token
- Assigned doctor
- Room number
- Current stage
- Appointment information
- People ahead
- Estimated waiting minutes
- Predicted waiting minutes when sufficient data exists
- Prediction method
- Payment status
- Diagnostic report availability

Calculate peopleAhead using the assigned doctor's eligible queue.

Use PredictionService to calculate AI-based waiting time when sufficient historical data is available.

Otherwise use the statistical fallback:

Estimated waiting time = number of patients ahead × average consultation duration

Use a 12-minute average consultation estimate when historical data is unavailable.

Account for the current active consultation where possible.

Display predictions as estimates, not guaranteed waiting times.

For cancelled visits, display Appointment Cancelled.

Do not expose phone numbers, private clinical notes, or unrelated patient records.

Implement:

`GET /api/track/:trackingToken/reports`

Return completed text-based diagnostic reports only when the associated invoice is paid.

Enforce the payment restriction on the backend.

## API 16 — DEPARTMENT-WISE ADMIN ANALYTICS

`GET /api/analytics`

Protect this endpoint using:

`@UseGuards(AuthGuard, AdminGuard)`

Return:

- activeQueue
- dischargedToday
- pendingDiagnostics
- avgWaitMins
- dailyPatientCounts
- queueTrend
- serviceFlowTrend
- departmentProgress
- departmentWiseFlow
- activePriorityPatient
- onDutyDoctors
- staffCount
- scheduledAppointments
- forecast

Department-wise flow includes:

- Department name
- Waiting patients
- Patients in consultation
- Patients in diagnostics
- Results-ready patients
- Patients awaiting billing
- Discharged patients
- Available doctors

Calculate statistics using actual PostgreSQL records.

Calculate average waiting time using:

calledAt minus checkedInAt.

Exclude cancelled and unarrived appointments from active waiting statistics.

Use JavaScript loops, functions, conditions, and array methods.

Forecast entries contain:

- day
- predictedPatients
- peakHours
- alert
- predictionMethod

Do not generate fake live statistics.

Show empty states when no data exists.

## API 17 — AI PREDICTION ENDPOINTS

Implement:

`GET /api/predictions/waiting-time/:visitId`

Allow authorized staff to retrieve a patient's estimated waiting time.

Return:

- visitId
- peopleAhead
- averageConsultationMinutes
- predictedWaitingMinutes
- predictionMethod
- historicalSampleCount
- meanAbsoluteError, when available

Implement:

`GET /api/predictions/demand`

Admin access only.

Return seven-day service demand forecasts.

Include:

- Date
- Department
- Predicted patient count
- Expected peak hours
- Available doctors
- Demand alert
- Prediction method
- Historical sample count
- Mean absolute error, when available

Use PredictionService.

Do not use external AI APIs.

## API 18 — PUBLIC TV QUEUE DISPLAY

`GET /api/display`

Return:

- Currently serving tokens
- Room numbers
- Department or service locations
- Upcoming eligible tokens
- Queue status

Do not expose:

- Patient names
- MRN numbers
- Phone numbers
- Clinical notes
- Prescriptions
- Diagnostic results

This endpoint must be publicly accessible.

---

# 5. COMPLETE PATIENT WORKFLOW

## Patient Without Diagnostic Tests

Patient Registration

→ Token Generation

→ Waiting OPD

→ Doctor Consultation

→ Pending Billing

→ Payment Confirmation

→ Discharged

## Patient With Diagnostic Tests

Patient Registration

→ Token Generation

→ Waiting OPD

→ Doctor Consultation

→ Diagnostic Test Booking

→ Waiting Diagnostics

→ Laboratory Result Completion

→ Results Ready

→ Return to Assigned Doctor

→ Final Consultation

→ Pending Billing

→ Payment Confirmation

→ Discharged

## Appointment Workflow

Appointment Booking

→ Scheduled

→ Reschedule or Cancel, if required

→ Arrival Confirmation

→ Waiting OPD

→ Doctor Consultation

→ Normal Patient Journey

## Staff Registration Workflow

Admin Login

→ Register Healthcare Staff

→ Save Staff in User Entity

→ New Staff Login

→ Role-Based Portal

## Workflow Rules

- Doctors see only assigned patients.
- Off-duty doctors cannot receive new patient assignments.
- Doctors on break cannot call new patients.
- Scheduled patients cannot enter the consultation queue before arrival.
- Cancelled patients cannot enter active queues.
- All ordered diagnostic tests must complete before returning to the doctor.
- Patients cannot pay twice.
- Discharged patients disappear from active queues.
- Invalid stage transitions must be rejected.
- Do not interrupt an active consultation automatically.
- Use the original queue priority order for this academic demonstration.

---

# 6. AI-BASED WAITING TIME PREDICTION AND SERVICE DEMAND FORECASTING

Create:

`backend/src/prediction.service.ts`

Implement basic supervised machine learning using simple linear regression.

Do not install machine learning packages.

Use only native JavaScript and TypeScript syntax required by NestJS.

## 6.1 Linear Regression Algorithm

Implement a reusable function that accepts two numerical arrays:

- xValues
- yValues

Calculate:

- Number of observations
- Mean of x
- Mean of y
- Slope
- Intercept

Use the following formula:

m = sum((x - meanX) × (y - meanY)) / sum((x - meanX)²)

b = meanY - m × meanX

Prediction:

y = m × x + b

Where:

- m is the slope
- b is the intercept
- x is the input value
- y is the predicted output

Implement using JavaScript:

- Arrays
- for loops
- reduce()
- Functions
- Conditions
- Arithmetic operators

Handle:

- Empty arrays
- Invalid numerical values
- Insufficient historical data
- Zero denominator
- Negative predictions

Do not return NaN or Infinity.

Use a statistical fallback when a regression model cannot be trained reliably.

## 6.2 AI-Based Patient Waiting Time Prediction

Use historical patient records from PostgreSQL.

For each historical completed consultation:

- Retrieve checkedInAt.
- Retrieve calledAt.
- Calculate actual waiting time in minutes.
- Retrieve assigned doctor and department.
- Reconstruct the approximate number of eligible patients ahead at check-in using historical visit timestamps and priority where possible.

Exclude:

- Cancelled visits
- Unarrived appointments
- Invalid timestamps
- Records without a first consultation call

Use training pairs:

- X = reconstructed historical queue size
- Y = actual historical waiting minutes

Train the linear regression model using historical data.

Use doctor-specific data when enough records exist.

Otherwise use department-level data.

Use at least ten valid training records with variation in queue size before using the model.

For the current patient:

1. Determine current eligible patients ahead.
2. Apply the trained regression model.
3. Calculate predicted waiting minutes.
4. Clamp negative results to zero.
5. Round the result to whole minutes.
6. Return prediction method and historical sample count.

If sufficient historical data is unavailable:

Use:

Estimated waiting time = peopleAhead × average consultation duration

Use actual totalConsultationMinutes from historical visits to calculate average consultation duration.

Use a 12-minute default when historical consultation durations are unavailable.

Account for an ongoing consultation using the available elapsed consultation time.

Label the methods accurately:

- AI Prediction — Linear Regression
- Statistical Estimate — Historical Average
- Default Estimate — Limited Data

Do not label the fallback as AI.

Only predict waiting time for relevant waiting stages.

## 6.3 AI-Based Service Demand Forecasting

Retrieve historical patient arrivals from PostgreSQL.

Group patient arrivals by:

- Date
- Department

Use actual checkedInAt timestamps.

Exclude cancelled and unarrived appointments.

Construct daily patient counts, including zero-arrival days within the observed historical period.

Use:

- X = chronological day index
- Y = number of patient arrivals on that day

Train a simple linear regression model for:

- General OPD
- Cardiology
- Other registered doctor departments
- Overall hospital demand

Require at least fourteen observed historical days before using regression for demand forecasting.

Predict patient demand for the next seven days.

Round predictions to whole patient counts.

Prevent negative patient predictions.

Return:

- Forecast date
- Department
- Predicted patient count
- Expected peak hours
- Available doctors
- Demand alert
- Prediction method

If sufficient historical data is unavailable:

- Use a simple historical moving average where possible.
- Clearly label it Statistical Estimate.
- Show Insufficient Historical Data when no useful records exist.

Do not invent forecasts without historical data.

## 6.4 Peak Hour Prediction

Use historical patient check-in timestamps.

Group arrivals by hour.

Calculate the average number of arrivals per hour.

Identify the busiest historical hours.

Return the top expected peak-hour periods.

Use JavaScript:

- Objects
- Arrays
- Loops
- map()
- reduce()
- sort()

Clearly describe peak hours as historical-pattern estimates.

## 6.5 Department Demand Alerts

Calculate estimated daily service capacity using:

- Number of on-duty doctors
- Average consultation duration
- Configurable demonstration working hours, default eight hours

Estimated capacity:

Available doctors × working minutes / average consultation minutes

Compare predicted patient demand with estimated capacity.

Display:

- Normal Demand
- Moderate Demand
- High Demand
- No Doctor Available

If predicted demand exceeds estimated capacity, display a high-demand warning.

Treat capacity as an approximate demonstration calculation.

Do not automatically change medical priorities or staff schedules based on predictions.

## 6.6 Prediction Evaluation

When sufficient historical records exist:

- Sort historical observations chronologically.
- Use the earlier observations for training.
- Use the latest observations for testing.
- Calculate Mean Absolute Error using actual and predicted values.

MAE = sum(abs(actual - predicted)) / number of test observations

Return MAE with the prediction results.

Use a simple chronological 80/20 training and testing split when enough observations exist.

If evaluation is not possible, return null and display Not Enough Data to Evaluate.

Do not invent accuracy percentages.

Do not claim the model is medically validated.

## 6.7 Historical Demonstration Data

Implement an optional development-only historical demo data endpoint:

`POST /api/demo/history`

Admin access only.

Create fictional historical patient visits for approximately thirty days.

Include:

- General OPD visits
- Cardiology visits
- Different arrival times
- Different queue sizes
- Different waiting times
- Different consultation durations
- Completed diagnostic records where appropriate
- Paid invoices
- Discharged visits

Use the existing five entities.

Create consistent timestamps and realistic demonstration workflows.

Avoid duplicate demo records when the endpoint is called repeatedly.

Do not delete existing records.

Clearly identify generated historical records as fictional demo data.

Use these records to demonstrate how the prediction algorithm trains on stored data.

Do not claim that performance on fictional data represents real-world hospital accuracy.

---

# 7. FRONTEND UI DESIGN — YOUCARE CLEAN LIGHT-BLUE PORTAL

Create:

`frontend/src/styles/theme.css`

Preserve the original YouCare modern healthcare SaaS design.

Do not use a dark theme.

Do not use a left sidebar.

## 7.1 Colors and Typography

Background:

#F4F7FC

Font:

'Plus Jakarta Sans', with system sans-serif fallback.

Primary text:

#0F172A

Secondary text:

#64748B

Primary blue:

#3B82F6

Brand blue:

#2563EB

Card background:

#FFFFFF

Border:

#E2E8F0

Success:

#16A34A

Warning:

#F59E0B

Emergency:

#DC2626

Use clean typography and comfortable spacing.

## 7.2 Top Navigation Header

Left section:

- Medical cross created using CSS or text
- YouCare brand name
- Staff role badge

Center section:

- Rounded white pill navigation container
- border-radius: 999px
- Active navigation tab with royal-blue background
- Active tab text in white

Right section:

- Live status indicator
- Live TV Board button
- Staff name
- Staff initials avatar
- Logout button

Use Bootstrap Flex Utilities and CSS Flexbox.

Make navigation responsive.

## 7.3 Card Design

Use:

- White backgrounds
- 20px border radius
- Light gray borders
- Soft shadows
- Comfortable padding
- Consistent spacing

Card shadow:

`0 4px 20px rgba(15, 23, 42, 0.04)`

## 7.4 Featured Spotlight Card

Use:

`linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)`

Include:

- White text
- Today's Info white pill badge
- AI-based demand forecast
- Expected peak hours
- Department demand alerts
- Decorative CSS shapes

## 7.5 Primary Buttons

Use:

- Royal-blue background
- Rounded pill shape
- White text
- Hover effects
- Disabled states
- Loading states

## 7.6 Bootstrap Components

Use:

- Containers
- Grid
- Rows
- Columns
- Navbar
- Cards
- Buttons
- Tables
- Forms
- Badges
- Alerts
- Modals
- Progress bars
- Flex utilities

Use advanced CSS concepts:

- Flexbox
- Positioning
- Display properties
- Pseudo-elements
- Filters
- Gradients
- Shadows
- Transitions
- Hover effects
- Responsive media queries

## 7.7 Status Colors

- Emergency: red
- Priority: orange
- Appointment: purple
- Walk-in: blue
- Results Ready: green
- On Duty: green
- On Break: amber
- Off Duty: gray
- Pending Billing: amber
- Paid: green
- Cancelled: gray

## 7.8 Charts and Visualizations

Use HTML, CSS, JavaScript, and Bootstrap.

Create:

- CSS bar charts
- Gradient bars
- Bootstrap progress bars
- Percentage-based chart widths and heights
- CSS hover tooltips
- Labels
- Legends

Do not install chart libraries.

---

# 8. FRONTEND STRUCTURE AND ROLE-BASED ROUTING

Create:

- frontend/src/App.jsx
- frontend/src/main.jsx
- frontend/src/context/AuthContext.jsx
- frontend/src/api/api.js
- frontend/src/store/store.js
- frontend/src/store/queueReducer.js
- frontend/src/store/queueActions.js
- frontend/src/hooks/useLivePolling.js
- frontend/src/components/
- frontend/src/pages/
- frontend/src/pages/AllPages.jsx
- frontend/src/styles/theme.css

Use functional React components.

Use reusable components and props.

## 8.1 AuthContext

Implement authentication using Context API.

Manage:

- user
- access_token
- isAuthenticated
- loginUser
- logoutUser

Store user and access_token in localStorage for the local academic demonstration.

Validate stored sessions using GET /api/auth/me.

Clear invalid or expired sessions.

Use native fetch() for API requests.

Create a reusable API helper that attaches:

`Authorization: Bearer SESSION_TOKEN`

## 8.2 Default Home Routes

- admin → /
- receptionist → /queue
- doctor → /consultation
- lab_tech → /diagnostics
- billing_clerk → /billing

## 8.3 Protected Routes

Implement:

- ProtectedRoute
- AdminOnlyRoute
- RoleRoute

Only admin may render DashboardPage.

Redirect unauthorized users to their role-specific home route.

Use React Router Navigate.

Protect every staff portal.

## 8.4 Navigation Tabs

Admin:

- Dashboard
- Patient Queue
- Consultation
- Diagnostics
- Billing
- Reports

Receptionist:

- Patient Queue
- Reports

Doctor:

- Consultation
- Reports

Lab Technician:

- Diagnostics

Billing Clerk:

- Billing
- Reports

All authenticated users see:

- Live TV Board
- Logout

Staff registration and staff management are available through the admin dashboard.

Do not create a separate sidebar or unnecessary additional page.

Public routes:

- /login
- /display
- /track/:trackingToken

---

# 9. IMPLEMENT ALL NINE FRONTEND SCREENS

## SCREEN 1 — LOGIN PAGE

Route:

`/login`

Component:

LoginPage

Create a modern light-blue login page.

Include:

- YouCare branding
- Welcome heading
- Email input
- Password input
- Show/hide password
- Sign In button
- Loading state
- Validation messages
- Login errors

Include six development quick-login pills:

- Admin [Dashboard]
- Reception [Portal]
- Dr. Leslie [OPD Portal]
- Dr. Savannah [Cardio Portal]
- Lab Tech [Portal]
- Billing [Portal]

Quick-login workflow:

1. Seed demonstration accounts if necessary.
2. Log in using the selected account.
3. Store authentication session.
4. Redirect to the correct role-specific portal.

Newly registered staff must also be able to log in through the normal login form.

Use controlled React forms.

Use useState.

Use HTML5 validation.

Show demo login buttons only in development mode.

---

## SCREEN 2 — ADMIN DASHBOARD

Route:

`/`

Component:

DashboardPage

Admin access only.

### Dashboard Header

Display:

- Good Morning, Selena! or appropriate time-based greeting
- Current date
- Live status
- + Check New button linking to /queue
- + Register Staff button
- Manage Staff button

Use the logged-in administrator's first name.

### KPI Summary

Display:

- Active Patients
- Average Waiting Time
- Pending Diagnostics
- Discharged Today

### Healthcare Staff Registration Modal

When admin clicks + Register Staff, open a Bootstrap modal.

Fields:

- Full name
- Email
- Password
- Role
- Department
- Room number
- Consultation fee

Role options:

- Doctor
- Receptionist
- Lab Technician
- Billing Clerk

Show room number and consultation fee only when Doctor is selected.

Use controlled forms and conditional rendering.

Connect to:

`POST /api/staff/register`

Display Bootstrap success and error alerts.

After successful registration:

- Close or reset the modal.
- Refresh staff records.
- Refresh doctor list.
- Update dashboard data.

### Staff Management Modal

When admin clicks Manage Staff, display a Bootstrap modal containing a staff table.

Columns:

- Name
- Email
- Role
- Department
- Room
- Duty status
- Actions

Provide:

- Search by staff name
- Role filter
- Department filter
- Edit staff details

Use:

`GET /api/staff`

`PATCH /api/staff/:id`

### Original Seven-Card Dashboard Layout

#### CARD 1 — Queue & Wait Trend

Display:

- Patient queue volume
- Historical waiting time
- Average waiting time
- AI-predicted waiting time where available
- Waiting-time threshold
- Calculated efficiency indicator where sufficient data exists

Use CSS charts and labels.

Do not hardcode fake efficiency percentages.

#### CARD 2 — AI Flow Advisory

Create the royal-blue gradient spotlight card.

Include:

- Today's Info badge
- Predicted patient demand
- Expected peak hours
- Available doctors
- Demand warnings
- Prediction method

Clearly distinguish linear regression predictions from statistical fallback estimates.

#### CARD 3 — Service Flow Trend

Display:

- Historical daily patient arrivals
- Rolling average waiting time
- Completed visits

Use CSS bar charts.

#### CARD 4 — Department-Wise Patient Flow

Display department filters.

Include:

- General OPD
- Cardiology
- Other registered departments
- All Departments

Display patient counts and Bootstrap progress bars for:

- Waiting OPD
- In Consultation
- Diagnostics
- Results Ready
- Pending Billing
- Discharged

Use actual PostgreSQL data.

#### CARD 5 — Active Priority Patient

Display:

- Highest-ranked eligible patient
- OPD token
- MRN
- Assigned doctor
- Room number
- Current stage
- Priority badge
- Estimated waiting time
- Private tracking link

Do not generate QR codes.

#### CARD 6 — AI Patient Flow & Seven-Day Demand Forecast

Create a vertical blue-gradient rounded bar chart using HTML and CSS.

Display:

- Next seven days
- Predicted patient counts
- Department filter
- Expected peak hours
- Demand alerts
- Prediction method
- Historical sample count
- Mean Absolute Error when available

Use dark #1E293B hover tooltips.

Use the actual linear regression prediction results returned by the backend.

Show an insufficient-data message when necessary.

Provide a development-only Load Historical Demo Data button with confirmation.

After loading fictional history, refresh analytics and predictions.

#### CARD 7 — My Doctors

Display:

- Doctor initials avatar
- Doctor name
- Department
- Room number
- Duty status
- Assigned patient count

Include newly registered doctors automatically.

Show:

- On Duty
- On Break
- Off Duty

Refresh dashboard data every four seconds.

---

## SCREEN 3 — RECEPTION, APPOINTMENTS AND PATIENT QUEUE

Route:

`/queue`

Component:

QueuePage

Access:

Receptionist and Admin.

Create a responsive two-column Bootstrap layout.

### Left Card — Unified Patient Registration

Fields:

- Existing patient search
- Full name
- Age
- Gender
- Phone
- Doctor selection
- Priority
- Appointment date and time

Search existing patients by MRN or phone.

Allow selection of the correct existing patient.

Doctor selector displays:

- Doctor name
- Department
- Room
- Consultation fee
- Duty status

Priority options:

- Walk-in
- Appointment
- Priority
- Emergency

Show appointment date and time when Appointment is selected.

Buttons:

- Generate Token
- Clear Form

Use controlled React forms.

Use HTML5 and JavaScript validation.

After registration display:

- Patient MRN
- OPD token
- Assigned doctor
- Room number
- Consultation fee
- Appointment date and time, if applicable
- Private patient tracking link
- Print Token button

### Right Card — Live Queue and Appointment Management

Create two Bootstrap tabs:

- Live Queue
- Appointments

Live Queue columns:

- Token
- Patient name
- MRN
- Doctor
- Priority
- Stage
- Check-in time
- Estimated waiting time
- Actions

Provide:

- Search
- Doctor filter
- Priority filter
- Stage filter
- View Tracker

Appointments tab columns:

- Patient name
- MRN
- OPD token
- Doctor
- Appointment date
- Appointment time
- Status
- Actions

Provide:

- Doctor filter
- Date filter
- Arrive button
- Reschedule button
- Cancel button

Reschedule opens a Bootstrap modal with a new appointment date and time.

Cancel opens a confirmation modal.

Connect all actions to the corresponding backend endpoints.

Use useMemo for filtering.

Refresh queue and appointments every four seconds.

---

## SCREEN 4 — DOCTOR CONSULTATION PORTAL

Route:

`/consultation`

Component:

DoctorConsolePage

Access:

Doctor and Admin.

### Top Bar

Display:

- Doctor name
- Department
- Room number
- Duty status switcher

Duty status options:

- On Duty
- On Break
- Off Duty

Doctors see only their assigned patients.

Admin may select a doctor.

### Left Card — OPD Queue

Display:

- OPD token
- Patient name
- Priority
- Current waiting time
- Predicted waiting time
- Current stage

Highlight emergency patients.

Highlight results-ready patients using green badges.

Provide Call Next button.

Use the backend queue ordering.

When a patient is called:

- Set currentStage to in_consultation.
- Update the consultation panel.
- Update the public TV display.
- Update the patient tracker.

### Right Card — Clinical Consultation

Display:

- Patient name
- MRN
- Age
- Gender
- OPD token

Provide:

- Clinical Examination Notes textarea
- E-Prescription textarea
- Previous authorized patient history
- Completed laboratory results

Diagnostic test checkboxes:

- CBC Blood Panel — Rs. 1200
- Lipid & Liver Profile — Rs. 2500
- Chest X-Ray Digital — Rs. 1800
- MRI Brain Contrast — Rs. 12000

Display total selected diagnostic cost.

Use JavaScript array methods.

Buttons:

- Route to Diagnostics
- Complete & Send to Billing

Route to Diagnostics:

- Save clinical notes.
- Save prescription.
- Book diagnostic tests.
- Update invoice charges.
- Move patient to waiting_diagnostics.

Complete & Send to Billing:

- Save clinical notes.
- Save prescription.
- Move patient to pending_billing.

When all diagnostic tests are completed:

- Automatically show the patient again in the doctor's queue.
- Display Results Ready badge.
- Allow the doctor to call the patient again.
- Display completed diagnostic reports.

Preserve unsaved consultation notes during polling.

---

## SCREEN 5 — DIAGNOSTICS LAB PORTAL

Route:

`/diagnostics`

Component:

DiagnosticsPage

Access:

Lab Technician and Admin.

Create Pathology and Radiology sections.

Summary cards:

- Pending Tests
- Samples Collected
- Completed Tests

Worklist columns:

- OPD token
- Patient name
- Test name
- Category
- Assigned doctor
- Ordered time
- Status
- Actions

Provide:

- Search input
- Category filter
- Status filter
- Collect Sample button
- Laboratory Result textarea
- Save Report & Complete button

For pathology:

- Collect sample.
- Enter laboratory results.
- Complete test.

For radiology:

- Enter diagnostic report.
- Complete test.

Store reports as text in PostgreSQL.

When all tests for a visit are completed:

- Set currentStage to results_ready.
- Return patient to assigned doctor.

Use Bootstrap alerts.

Do not implement PDF uploads.

---

## SCREEN 6 — BILLING AND DISCHARGE PORTAL

Route:

`/billing`

Component:

BillingPage

Access:

Billing Clerk and Admin.

Display itemized invoice cards.

Each card contains:

- Invoice number
- Patient name
- MRN
- OPD token
- Assigned doctor
- Consultation fee
- Diagnostic tests
- Individual diagnostic charges
- Subtotal
- Discount input
- Final total

Payment methods:

- Cash
- Card
- Online

Use controlled React forms.

Calculate the displayed total when discount changes.

The backend must validate and calculate the final amount.

Buttons:

- Confirm Payment & Discharge
- Print Receipt

Use a Bootstrap confirmation modal.

After payment:

- Mark invoice paid.
- Discharge patient.
- Remove patient from active queue.
- Unlock diagnostic reports.
- Update dashboard statistics.

Printable receipt includes:

- YouCare branding
- Invoice number
- Patient name
- MRN
- OPD token
- Consultation charges
- Diagnostic charges
- Subtotal
- Discount
- Total paid
- Payment method
- Payment date

Use window.print() and CSS print styles.

Use Pakistani Rupees throughout.

---

## SCREEN 7 — PATIENT SERVICE HISTORY

Route:

`/history`

Component:

PatientHistoryPage

Access:

- Admin
- Receptionist
- Doctor
- Billing Clerk

Provide search by:

- MRN
- Phone number

Display authorized patient profile.

Display chronological visit cards containing role-appropriate information:

- Visit date
- OPD token
- Assigned doctor
- Department
- Appointment date and time
- Appointment status
- Clinical notes
- Prescriptions
- Diagnostic test names
- Laboratory results
- Invoice details
- Payment status
- Discharge date

Include cancelled appointment history.

Use reusable React components and props.

Display loading, empty, and not-found states.

Enforce clinical information restrictions.

---

## SCREEN 8 — PUBLIC WAITING ROOM TV BOARD

Route:

`/display`

Component:

TvDisplayPage

Public page.

Create a full-screen light-blue and white waiting room display.

Header:

- YouCare branding
- Live Hospital Queue
- Current date and time
- Live status indicator

Left section:

NOW SERVING

Display:

- Large OPD token
- Room number
- Department or service location

Right section:

UP NEXT

Display:

- Upcoming OPD tokens
- Room numbers
- Queue order

Refresh automatically every four seconds.

Play an audio chime when a new token is called.

Use:

- HTML5 audio
- useRef
- useEffect
- Locally available or generated audio asset

Provide:

- Enable Sound
- Mute

Require user interaction before playing audio.

Do not replay the same notification every polling cycle.

Never display private patient information.

---

## SCREEN 9 — MOBILE PATIENT TRACKER

Route:

`/track/:trackingToken`

Component:

PatientTrackerPage

Public through the private tracking link.

Create a mobile-first digital patient pass.

Display:

- YouCare branding
- OPD token badge
- Assigned doctor
- Room number
- Appointment date and time, if applicable
- People ahead
- Estimated waiting time
- AI-predicted waiting time where available
- Prediction method
- Current journey stage
- Live status
- Last updated time

Create a patient journey stepper using HTML, CSS, and Bootstrap.

Stages:

1. Registered
2. Waiting for Doctor
3. Consultation
4. Diagnostics, if required
5. Results Ready
6. Billing
7. Discharged

Highlight the current stage.

Skip unnecessary diagnostic stages for patients without tests.

Display appropriate notifications:

- Your appointment is scheduled.
- Please wait for your turn.
- You are next in the queue.
- Please proceed to your assigned room.
- Please proceed to diagnostic services.
- Your results are ready.
- Please return to your doctor.
- Please proceed to billing.
- Your visit is complete.
- Your appointment has been cancelled.

When a patient's stage changes, display a Bootstrap notification alert.

Provide an optional Enable Sound button for queue notifications.

Use HTML5 audio and useRef.

Do not use SMS services or external push notification services.

### Diagnostic Reports Section

If paymentStatus = unpaid:

- Display Pay Bill to Unlock.
- Do not expose report text.

If paymentStatus = paid:

- Display completed diagnostic reports.

Refresh every four seconds.

Handle invalid tracking links gracefully.

Do not use QR codes.

---

# 10. BASIC REDUX AND LIVE POLLING

Use basic Redux instead of Redux Toolkit.

Create:

- frontend/src/store/store.js
- frontend/src/store/queueReducer.js
- frontend/src/store/queueActions.js

Use:

- createStore
- Actions
- Reducers
- Dispatch
- Provider
- useSelector
- useDispatch

Queue state:

- patients
- loading
- error
- lastUpdated

Actions:

- QUEUE_LOADING
- QUEUE_SUCCESS
- QUEUE_ERROR

Use Redux for shared patient queue state.

Use Context API separately for authentication.

## Custom Polling Hook

Create:

`frontend/src/hooks/useLivePolling.js`

Use:

- useEffect
- useRef
- setInterval
- clearInterval
- fetch()
- async/await

Refresh relevant data every four seconds.

Automatically refresh:

- Admin dashboard
- Staff list where relevant
- Reception queue
- Appointment list
- Doctor consultation portal
- Diagnostic worklist
- Billing portal
- Public TV display
- Mobile patient tracker

Prevent overlapping requests.

Clean up intervals when components unmount.

Refresh immediately after successful workflow actions.

Preserve unsaved form inputs.

Display connection status and last updated time.

Do not use WebSockets or Socket.IO.

---

# 11. PRINTABLE PATIENT TOKEN AND PAYMENT RECEIPT

Use HTML, CSS, Bootstrap, and window.print().

## Patient Token

Include:

- YouCare branding
- Patient name
- MRN
- OPD token
- Assigned doctor
- Room number
- Appointment information, if applicable
- Registration date and time
- Private tracking link

Use a configurable frontend base URL when generating tracking links.

For mobile access on the same local network, document how to use the computer's reachable LAN address instead of localhost.

## Payment Receipt

Include:

- YouCare branding
- Invoice number
- Patient name
- MRN
- OPD token
- Consultation charges
- Diagnostic charges
- Subtotal
- Discount
- Total paid
- Payment method
- Payment date

Use CSS @media print to hide navigation and unrelated components.

Do not install PDF generation or QR code libraries.

---

# 12. VALIDATION, ERROR HANDLING AND SECURITY

Use HTML5 validation and JavaScript validation on the frontend.

Use controlled React forms.

Demonstrate:

- onClick
- onChange
- onSubmit

Use DTOs and ValidationPipe on the backend.

Validate:

- Required fields
- Email format
- Password length
- Unique staff email
- Staff role
- Department
- Doctor room number
- Consultation fee
- Patient age
- Phone number
- Doctor selection
- Priority
- Appointment date and time
- Duplicate appointment slots
- Diagnostic test selection
- Laboratory report text
- Discount
- Payment method
- Workflow stage transitions

Use HTTP status codes:

- 400 Bad Request
- 401 Unauthorized
- 403 Forbidden
- 404 Not Found
- 409 Conflict
- 500 Internal Server Error

Use Bootstrap alerts.

Disable submit buttons while requests are running.

Never expose password hashes or database credentials.

Use secure random tracking identifiers.

Protect private patient information.

Do not log sensitive information.

Restrict staff registration to admin.

Restrict demo data generation to local development mode.

Do not present AI predictions as guaranteed or clinically validated.

---

# 13. GIT, GITHUB AND POSTMAN TESTING

## Git

Create meaningful commits after major development phases.

Example commit messages:

- Initialize NestJS and React applications
- Configure PostgreSQL and TypeORM entities
- Implement authentication and staff registration
- Implement patient registration and appointment management
- Implement live queue and doctor availability
- Implement consultation and diagnostic workflow
- Implement billing and patient history
- Implement JavaScript linear regression predictions
- Build YouCare frontend portals
- Implement Redux and live polling
- Complete testing and documentation

Do not commit .env or actual database credentials.

## Postman

Create a Postman collection containing all implemented REST API endpoints.

Include example request bodies.

Include authentication headers.

Test:

- Demo account seeding
- Valid login
- Invalid login
- Unauthorized requests
- Staff registration
- Duplicate staff email rejection
- Non-admin staff registration rejection
- Newly registered staff login
- Staff management
- Doctor availability
- Patient registration
- Existing patient selection
- Appointment booking
- Appointment rescheduling
- Appointment cancellation
- Duplicate appointment slot rejection
- Appointment arrival confirmation
- Queue retrieval
- Queue sorting
- Patient call
- Consultation completion
- Diagnostic test booking
- Sample collection
- Laboratory result completion
- Automatic return to doctor
- Billing
- Discount calculation
- Payment confirmation
- Duplicate payment rejection
- Patient discharge
- Patient history
- Department-wise dashboard
- Waiting time prediction
- Seven-day demand forecasting
- Prediction fallback when insufficient data exists
- Linear regression zero-denominator handling
- Prediction evaluation
- Public TV display
- Mobile patient tracker
- Diagnostic report payment restriction

Use fictional patient data.

Verify backend responses and database updates.

Do not introduce additional automated testing frameworks.

---

# 14. IMPLEMENTATION PHASES AND PROGRESS TRACKING

Implement the project in seven phases.

## PHASE 1 — FOUNDATION

- Create project root.
- Initialize NestJS backend.
- Initialize React frontend.
- Install required dependencies.
- Configure PostgreSQL.
- Create five TypeORM entities.
- Verify database connectivity.

## PHASE 2 — AUTHENTICATION AND STAFF MANAGEMENT

- Demo accounts.
- Password hashing.
- Login and logout.
- Session tokens.
- Authentication guards.
- Role guards.
- Staff registration.
- Staff management.
- AuthContext.
- Protected routes.

## PHASE 3 — PATIENT REGISTRATION AND APPOINTMENTS

- Patient search.
- Patient registration.
- MRN generation.
- OPD token generation.
- Doctor availability.
- Appointment booking.
- Appointment rescheduling.
- Appointment cancellation.
- Appointment activation.
- Priority queue.
- Patient call.

## PHASE 4 — COMPLETE HOSPITAL WORKFLOW

- Doctor consultation.
- Clinical notes.
- Prescriptions.
- Diagnostic test booking.
- Laboratory result records.
- Automatic return to doctor.
- Billing.
- Payment.
- Discharge.
- Patient history.

## PHASE 5 — FRONTEND UI

- YouCare light-blue theme.
- Horizontal pill navigation.
- All nine screens.
- Staff registration modal.
- Staff management modal.
- Appointment management interface.
- Bootstrap components.
- Responsive layouts.

## PHASE 6 — LIVE FEATURES AND AI PREDICTION

- Basic Redux.
- Custom polling hook.
- Live TV display.
- Queue notifications.
- Mobile patient tracker.
- Printable tokens.
- Printable receipts.
- Department-wise dashboard.
- JavaScript linear regression.
- AI waiting time prediction.
- Seven-day demand forecasting.
- Peak hour estimation.
- Historical demonstration data.
- Prediction evaluation.

## PHASE 7 — FINAL VERIFICATION

- Postman testing.
- Manual workflow testing.
- Staff registration testing.
- Appointment management testing.
- Role permission testing.
- AI prediction testing.
- Backend build.
- Frontend build.
- Bug fixing.
- Documentation.

Create PROJECT_SPEC.md containing this specification.

Replace the actual database password with a placeholder before saving or committing PROJECT_SPEC.md.

Create PROGRESS.md containing:

- Current phase
- Completed tasks
- Remaining tasks
- Build results
- Test results
- Known issues
- Next steps

Update PROGRESS.md after each completed phase.

Do not recreate existing applications.

Do not overwrite working code unnecessarily.

Continue implementation while execution resources are available.

If the session ends, preserve progress so implementation can continue later.

---

# 15. ACADEMIC SYLLABUS MAPPING

Include a section in README.md explaining how the actual implementation demonstrates Labs 01–15.

Lab 01:

HTML5, CSS3, Bootstrap Grid, Bootstrap components, Git, GitHub.

Lab 02:

Flexbox, positioning, display properties, pseudo-elements, CSS filters and effects, Bootstrap flex utilities.

Lab 03:

JavaScript syntax, variables, objects, conditions, operators, and hoisting concepts.

Lab 04:

Loops, arrays, array methods, functions, ES6 classes, arrow functions, destructuring, ternary operators.

Lab 05:

Spread operator, rest parameters, modules, callbacks, promises, async/await.

Lab 06:

Events, DOM access where appropriate, form validation, dynamic UI updates.

Lab 07:

Node.js modules, basic non-sensitive file operations where appropriate, REST APIs, Postman.

Lab 08:

NestJS services, providers, Dependency Injection, DTOs, ValidationPipe, class-validator, class-transformer.

Lab 09:

Authentication, authorization, input validation, middleware, guards, pipes.

Lab 10:

PostgreSQL, TypeORM entities, relationships, repositories.

Lab 11:

React initialization, JSX, functional components, props, CSS styling.

Lab 12:

Component state, reusable components, API communication, props.

Lab 13:

useState, useEffect, useMemo, useRef, custom hooks, Context API.

Lab 14:

Redux, controlled forms, React Router.

Lab 15:

React routes, links, frontend and backend REST API integration.

Explain which source code files demonstrate each concept.

Do not claim that a syllabus concept was implemented if it is not present in the source code.

Clearly document that the manually implemented linear regression algorithm is an additional requirement of the approved project, implemented using the JavaScript programming fundamentals covered in the syllabus.

---

# 16. FINAL BUILD VERIFICATION AND DOCUMENTATION

Run inside backend:

`npm run build`

Run inside frontend:

`npm run build`

Fix all discovered compilation errors, broken imports, and integration issues.

Start backend using:

`npm run start:dev`

Ensure the startup command loads the local .env configuration.

Start frontend using:

`npm run dev`

Default URLs:

- Frontend: http://localhost:5173
- Backend: http://localhost:3000/api
- TV Board: http://localhost:5173/display

Verify PostgreSQL connectivity.

Verify all six demonstration accounts.

Register at least one additional fictional doctor through the admin staff registration interface.

Verify that the newly registered doctor can log in and receive assigned patients.

Verify all nine frontend screens.

Verify the complete patient journey with and without diagnostic tests.

Verify:

- Healthcare staff registration
- Patient registration
- Doctor availability
- Appointment booking
- Appointment rescheduling
- Appointment cancellation
- Appointment activation
- Token generation
- Priority queue
- Doctor consultation
- Diagnostic test booking
- Laboratory result records
- Automatic return to doctor
- Billing
- Payment
- Discharge
- Patient history
- Department-wise dashboards
- TV display
- Queue notifications
- Mobile patient tracker
- Live polling
- AI waiting time prediction
- AI service demand forecasting
- Prediction fallback
- Prediction evaluation

Create README.md containing:

- Project overview
- Official project requirements
- Implemented features
- Technology stack
- Folder structure
- PostgreSQL setup
- Environment configuration
- Backend installation commands
- Frontend installation commands
- Backend startup instructions
- Frontend startup instructions
- Demo login credentials
- Database entity relationships
- REST API endpoints
- Patient workflow
- Staff registration workflow
- Appointment management
- AI linear regression explanation
- Waiting time prediction explanation
- Service demand forecasting explanation
- Postman testing instructions
- Syllabus mapping
- Git and GitHub instructions
- Known limitations

At the end, provide a final implementation report containing:

1. Completed features.
2. Backend build result.
3. Frontend build result.
4. PostgreSQL connection status.
5. Postman and manual test results.
6. Demo login credentials.
7. AI prediction algorithm and evaluation results.
8. Startup instructions.
9. Remaining issues, if any.

Do not claim tests passed unless they were actually executed.

Do not claim PostgreSQL integration works unless the connection was verified.

Do not claim AI accuracy without actual evaluation.

Do not leave incomplete pages, placeholder buttons, or non-functional forms.

Begin implementation now.

Preserve the original YouCare light-blue interface, original five TypeORM entities, six demonstration staff accounts, all nine screens, and complete hospital patient workflow.

Implement every official project requirement using the specified syllabus-based technology stack and the basic JavaScript linear regression algorithm.

Keep the source code simple enough for a university student to understand and explain during a viva.

