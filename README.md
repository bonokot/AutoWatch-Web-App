# AutoWatch – Fleet Management System

AutoWatch is a full-stack fleet management web application designed to help organisations manage their vehicles, drivers, bookings, trips and vehicle maintenance through a centralised platform.

The system provides management functionality for overseeing fleet operations while allowing drivers to interact with the vehicle-booking process. It aims to simplify fleet administration, improve vehicle utilisation and provide a structured approach to managing fleet-related information.

Developed as part of an Honours-level software engineering project, AutoWatch demonstrates practical full-stack development, relational database design, REST API development, authentication and role-based access control.

---

## Application Preview

<!-- Replace these image paths with the actual screenshot filenames placed in docs/screenshots/. -->

### Login

![AutoWatch Login Screen](docs/screenshots/login.png)

### Dashboard

![AutoWatch Dashboard](docs/screenshots/dashboard.png)

### Fleet Overview

![Fleet Overview](docs/screenshots/fleet.png)

### Vehicle Management

![Vehicle Management](docs/screenshots/vehicles.png)

---

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [User Roles](#user-roles)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Database Design](#database-design)
- [Application Screenshots](#application-screenshots)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Authentication and Security](#authentication-and-security)
- [API Overview](#api-overview)
- [Project Scope and Limitations](#project-scope-and-limitations)
- [Future Enhancements](#future-enhancements)
- [Author](#author)

---

## Project Overview

Managing a fleet involves coordinating vehicles, drivers, bookings, trips and maintenance activities while ensuring that vehicles are available and appropriately utilised.

AutoWatch provides a centralised web-based solution for managing these operations.

The application follows a client-server architecture:

1. The React frontend provides the user interface through which users interact with the system.
2. The Express.js backend processes requests, validates information and applies business rules.
3. The backend communicates with a MySQL database to retrieve, store and update application data.
4. JSON responses are returned to the frontend to update the user interface.

The system also implements authentication and role-based access control to ensure that users can only access functionality permitted by their assigned roles.

## Features

### 1. Dashboard

- Provides a central overview of fleet operations.
- Displays information retrieved from the vehicle, driver, assignment, trip and maintenance modules.
- Provides managers with a starting point for navigating the system.

### 2. Vehicle Management

- View and manage vehicle records.
- Maintain vehicle information, including registration number, make, model and year.
- Track vehicle availability and operational status.
- Manage vehicles available for booking and fleet operations.

### 3. Driver Management

- Maintain driver profiles and account information.
- Store driving licence details, including licence number, licence type and expiry date.
- Associate drivers with relevant fleet activities.

### 4. Vehicle Booking Management

- Allow drivers to submit vehicle-booking requests.
- Allow managers to review, approve or reject booking requests.
- Support booking cancellation.
- Store booking information, including the selected vehicle, driver, booking period and purpose.
- Validate booking dates to ensure that the end date and time occur after the start date and time.
- Check for conflicting approved bookings when a manager approves a request.

### 5. Trip Management

- Maintain trip records associated with vehicles and drivers.
- Record trip purpose and start and end dates/times.
- Capture starting and ending odometer readings.
- Maintain completed-trip information for fleet administration.

### 6. Vehicle Maintenance

- Record maintenance activities associated with individual vehicles.
- Categorise maintenance work, including:
  - Servicing
  - Repairs
  - Tyre replacements
  - Brake servicing
  - Battery replacements
  - Other maintenance activities
- Track maintenance statuses, scheduled dates and completion dates.
- Record maintenance descriptions, odometer readings and associated costs.

### 7. User Management

- Maintain system user accounts.
- Support manager and driver account types.
- Associate role-specific information with the relevant user account.

---

## User Roles

AutoWatch implements role-based access control to distinguish between management and driver functionality.

| Role | Responsibilities |
|---|---|
| **Manager** | Oversees fleet operations and manages vehicles, drivers, bookings, trips, maintenance records and user information. |
| **Driver** | Accesses driver-facing functionality, including submitting and managing their own vehicle bookings. |

Access permissions are enforced by the backend through authentication and authorisation middleware, rather than relying exclusively on frontend navigation restrictions.

---

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Programming Language | JavaScript |
| Frontend Build Tool | Vite |
| Routing | React Router |
| Styling | CSS |
| Backend Runtime | Node.js |
| Backend Framework | Express.js |
| Database | MySQL |
| Database Driver | mysql2 |
| Authentication | JSON Web Tokens (JWT) |
| Password Hashing | bcrypt |
| API Communication | REST API / JSON |

---

## System Architecture

The backend follows a layered architecture that separates request handling, business logic and database operations.

```text
                  React Frontend
                        |
                        |
                  HTTP Requests
                        |
                        v
                  Express Routes
                        |
                        v
                    Controllers
                        |
                        v
                     Services
                        |
                        v
                   Repositories
                        |
                        v
                   MySQL Database
```

### Architectural Components

| Layer | Responsibility |
|---|---|
| **Routes** | Define API endpoints and connect requests to the appropriate controllers. |
| **Controllers** | Handle incoming HTTP requests and return appropriate responses. |
| **Services** | Implement application logic, validation and business rules. |
| **Repositories** | Handle database queries and data access operations. |
| **Middleware** | Handle authentication and role-based authorisation. |

This structure promotes separation of concerns, maintainability and easier future development.

---

## Database Design

AutoWatch uses MySQL as its relational database management system.

The database contains the following core tables:

| Table | Description |
|---|---|
| `users` | Stores shared user account information. |
| `managers` | Stores manager-specific information linked to user accounts. |
| `drivers` | Stores driver-specific information, including licence details. |
| `vehicles` | Stores vehicle information and operational status. |
| `vehicle_assignments` | Stores vehicle-to-driver assignment records. |
| `vehicle_bookings` | Stores vehicle-booking requests and their approval statuses. |
| `trips` | Stores trip information and odometer readings. |
| `maintenance_records` | Stores vehicle maintenance records and associated information. |

The database uses primary keys, foreign keys and relational constraints to maintain relationships between users, vehicles, drivers, bookings, trips and maintenance records.

### Database Export

A MySQL database export is included in the repository:

`AutoWatchDB.sql`

This file can be imported into a local MySQL server to recreate the database structure and its included data.

---

## Application Screenshots

The following screenshots demonstrate key functionality within AutoWatch.

### Vehicle Management

![Vehicle Management](docs/screenshots/vehicles.png)

### Fleet Overview

![Fleet Overview](docs/screenshots/fleet.png)

### Vehicle Booking

![Vehicle Booking](docs/screenshots/bookings.png)

### Maintenance Management

![Maintenance Management](docs/screenshots/maintenance.png)

### Trip Management

![Trip Management](docs/screenshots/trips.png)

### User Management

![User Management](docs/screenshots/users.png)

---

## Getting Started

Follow the instructions below to set up and run AutoWatch locally.

### Prerequisites

Ensure that the following software is installed:

- [Node.js](https://nodejs.org/) – LTS version recommended.
- npm – Included with Node.js.
- [MySQL Community Server](https://dev.mysql.com/downloads/mysql/).
- [MySQL Workbench](https://dev.mysql.com/downloads/workbench/) or another MySQL client.
- [Git](https://git-scm.com/).

Verify your Node.js and npm installations:

```bash
node --version
npm --version
```

Verify your MySQL installation:

```bash
mysql --version
```

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git

cd YOUR-REPOSITORY
```

Replace the repository URL with the URL of your GitHub repository.

### 2. Set Up the Database

1. Start your MySQL server.
2. Create the database using the database name configured in the backend.
3. Import the SQL export included in the repository.

If the SQL file is located in the project root:

```bash
mysql -u YOUR_MYSQL_USERNAME -p < AutoWatchDB.sql
```

Alternatively, open `AutoWatchDB.sql` in MySQL Workbench and execute it against your MySQL server.

If the SQL export does not create the database automatically, create it first:

```sql
CREATE DATABASE your_database_name;
```

Make sure the database name and credentials match the backend configuration.

### 3. Configure and Install Backend Dependencies

The backend is located in the **project root directory**, not in a separate backend folder.

From the project root, install the backend dependencies:

```bash
npm install
```

Create a `.env` file in the project root.

An example configuration is provided below:

```env
PORT=8080

DB_HOST=localhost
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=your_database_name

JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=8h
```

**Note:** The database environment variable names above are examples. Use the exact variable names referenced in `src/config/database.js`.

Start the backend using the appropriate script defined in the root `package.json`:

```bash
npm run dev
```

Alternatively:

```bash
npm start
```

The backend should now be running at:

```text
http://localhost:8080
```

Keep this terminal open.

### 4. Configure and Install Frontend Dependencies

Open a second terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install the frontend dependencies:

```bash
npm install
```

The frontend API service should be configured to communicate with:

```text
http://localhost:8080/api
```

If the backend uses a different address or port, update the API base URL in the frontend API service accordingly.

Start the frontend:

```bash
npm run dev
```

Vite will provide a local development URL, typically:

```text
http://localhost:5173
```

Open this URL in your browser to access AutoWatch.

### 5. Sign In

Once the application is running, navigate to the frontend URL and sign in using an existing account.

If no test account is provided, create an account using the application's supported registration functionality.

The application requires the backend and MySQL database to be running for authentication and data operations to work correctly.

---

## Running the Application

The frontend and backend operate independently and must both be running.

| Component | Command | Default Address |
|---|---|---|
| Backend | `npm run dev` | `http://localhost:8080` |
| Frontend | `npm run dev` | `http://localhost:5173` |
| MySQL | Start MySQL Server | `localhost:3306` |

If the application fails to connect to the database, verify that:

- MySQL is running.
- The database exists.
- The backend `.env` file contains the correct credentials.
- The backend is running on the expected port.
- The frontend API base URL points to the correct backend address.

---

## Authentication and Security

AutoWatch implements JWT-based authentication and role-based authorisation.

The authentication process works as follows:

1. A user submits their email address and password through the login page.
2. The backend retrieves the corresponding user account.
3. The submitted password is verified against the stored password hash using bcrypt.
4. If authentication succeeds, the backend generates a signed JSON Web Token.
5. The frontend stores the authentication information and includes the token in subsequent API requests.
6. Authentication middleware verifies the token before allowing access to protected endpoints.
7. Role-based authorisation middleware restricts access to operations based on the authenticated user's role.

Protected API requests use the following HTTP header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

The JWT has a configurable expiration period, after which the user must authenticate again.

### Security Recommendations

Before deploying the application or making the repository public:

- Never commit `.env` files or production credentials.
- Use a strong, randomly generated JWT secret.
- Ensure passwords are stored as hashes rather than plaintext.
- Keep sensitive configuration outside the source code.
- Enforce authorisation checks on the backend.
- Avoid publishing database exports containing real personal information.
- Review Git commit history for accidentally committed secrets.

A basic `.gitignore` should contain:

```gitignore
node_modules/
.env
.env.*
!.env.example
dist/
build/
.DS_Store
```

If a secret has previously been committed, simply deleting it from the latest version is insufficient. Rotate the exposed credential and clean the repository history where necessary.

---

## API Overview

The backend exposes REST API endpoints under the `/api` prefix.

The main resource groups include:

| Resource | Endpoint Prefix | Purpose |
|---|---|---|
| Authentication | `/api/auth` | User authentication and login. |
| Users | `/api/users` | User account management. |
| Drivers | `/api/drivers` | Driver management. |
| Managers | `/api/managers` | Manager management. |
| Vehicles | `/api/vehicles` | Vehicle management. |
| Assignments | `/api/assignments` | Vehicle assignment management. |
| Trips | `/api/trips` | Trip record management. |
| Maintenance | `/api/maintenance` | Vehicle maintenance management. |
| Bookings | `/api/bookings` | Vehicle booking and approval management. |

Some endpoints require authentication, while others are restricted to specific roles.

The backend validates incoming requests and enforces ownership and permission rules where applicable.

---

## Project Scope and Limitations

AutoWatch focuses on the core administrative requirements of a fleet management system.

The current project scope does not include:

- Live GPS vehicle tracking.
- Real-time vehicle telemetry.
- Fuel transaction monitoring.
- Automated vehicle diagnostics.
- Live location updates from vehicles.

These capabilities may be considered for future development but should not be confused with functionality currently implemented in the application.

---

## Future Enhancements

Potential improvements include:

- Automated unit and integration testing.
- More advanced fleet analytics and reporting.
- Improved booking calendar and vehicle availability visualisations.
- Email and in-app notifications for booking decisions and maintenance events.
- Audit logging for important management actions.
- Deployment to cloud infrastructure.
- Additional security hardening and production configuration.

---

## Author

**Thapelo Bonoko**

Honours-level Information Technology Student

This project demonstrates practical experience in full-stack software development, database design, REST API development, authentication, role-based access control and application architecture.

For professional enquiries, please refer to the contact information available on my GitHub profile.

---

*Thank you for taking the time to explore AutoWatch!*
