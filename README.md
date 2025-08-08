# manufacturing-parts-inventory

Backend system for managing raw &amp; assembled parts in a manufacturing plant

## Table of Contents

- [Project Overview](#project-overview)
- [Tech Stack](#tech-stack)
- [Setup Instructions](#setup-instructions)
- [Environment Variables](#environment-variables)
- [Running the Project](#running-the-project)
- [API Endpoints](#api-endpoints)
- [Error Handling](#error-handling)
- [Notes](#notes)

## Project Overview

This project provides RESTful APIs to create and manage parts inventory:

- Supports **Raw** parts (purchased externally)
- Supports **Assembled** parts (built by combining raw and/or assembled parts)
- Enforces validation and prevents circular dependencies
- Supports atomic stock updates with MongoDB transactions

---

## Tech Stack

- Node.js with Express (TypeScript)
- MongoDB with Mongoose
- Class-based architecture following SOLID principles
- Transactional inventory management for data consistency

---

## Setup Instructions

1. Clone the repository:

   ```bash
   git clone <repo-url>
   cd manufacturing-parts-inventory
   ```

Install dependencies:

npm install
Create a .env file in the root with the following variables:

env

PORT=5000
MONGO_URI=mongodb://localhost:27017/your-db-name

Start the development server:

npm run dev

Environment Variables
Variable Description
PORT Port number for the server
MONGO_URI MongoDB connection string

Running the Project
Development mode with hot reload:

npm run dev

Build for production:

npm run build
npm start

API Endpoints
Create Part
POST /api/part

Create raw or assembled parts.

Request Body Examples:

Raw Part:

json
{
"name": "Bolt",
"type": "RAW"
}

Assembled Part:

json
{
"name": "Gearbox",
"type": "ASSEMBLED",
"parts": [
{"partId": "<bolt_id>", "quantity": 4},
{"partId": "<shaft_id>", "quantity": 2}
]
}

Add Quantity to Inventory

POST /api/part/:partId

Add stock quantity to raw or assembled parts.

For assembled parts, deducts constituent parts atomically.

Request Body:

json
{
"quantity": 10
}
Responses:

Success:

json
{
"status": "SUCCESS"
}

Failure (e.g., insufficient parts):

json
{
"status": "fail",
"message": "Insufficient quantity - Bolt"
}

Error Handling

All errors return JSON with status and message.

Example:

json
{
"status": "fail",
"message": "Part not found"
}

Notes

MongoDB must be running as a replica set for transaction support.
Circular dependency checks prevent invalid assembled parts.
Use Postman or any REST client to test API endpoints.
The codebase follows clean code principles with clear structure and TypeScript type safety.
