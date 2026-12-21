
# SMART NOTES – BACKEND DEVELOPMENT RULES

## 1. Backend Technology

Mandatory:
- Node.js
- Express.js
- MongoDB
- Mongoose
- JavaScript
- dotenv
- cors

Use REST API architecture.

Do not introduce:
- Spring Boot.
- Python backend.
- SQL databases.
- Firebase.
- Supabase.
- GraphQL.
- Unnecessary backend frameworks.

## 2. Backend Architecture

Follow a simple MVC-inspired structure.

Recommended structure:

server/
├── config/
│   └── db.js
├── models/
│   └── Note.js
├── controllers/
│   └── noteController.js
├── routes/
│   └── noteRoutes.js
├── middleware/
│   └── errorMiddleware.js
├── .env
├── .env.example
├── server.js
└── package.json

Do not place all backend logic inside server.js.

Keep database configuration, models, routes and controllers separate.

## 3. Database Rules

Use MongoDB with Mongoose.

Collection:
- notes

Note schema:

- title: String, required, trimmed, maximum 100 characters.
- content: String, required, trimmed, maximum 10000 characters.
- createdAt: Date.
- updatedAt: Date.

Use Mongoose timestamps.

MongoDB must generate document IDs automatically.

Do not introduce unnecessary collections or relationships.

## 4. Required API Endpoints

Implement only these endpoints:

### Create Note
POST /api/notes

Purpose:
Create a new note.

### Get All Notes
GET /api/notes

Purpose:
Retrieve all notes.

### Get Single Note
GET /api/notes/:id

Purpose:
Retrieve a specific note.

### Update Note
PUT /api/notes/:id

Purpose:
Update an existing note.

### Delete Note
DELETE /api/notes/:id

Purpose:
Delete a specific note.

### Search Notes
GET /api/notes?search=keyword

Purpose:
Search notes by title.

Search must be handled using MongoDB queries.

Do not create unnecessary endpoints.

## 5. API Response Standards

Use consistent JSON responses.

Successful response example:

{
  "success": true,
  "message": "Note created successfully",
  "data": {
    "_id": "example-id",
    "title": "Sample Note",
    "content": "Sample content"
  }
}

Error response example:

{
  "success": false,
  "message": "Note not found"
}

Use appropriate HTTP status codes:

- 200: Successful request.
- 201: Resource created.
- 400: Invalid input.
- 404: Resource not found.
- 500: Internal server error.

Maintain consistent response structures across endpoints.

## 6. Validation Requirements

Validate inputs on the backend.

Title:
- Must not be empty.
- Must not contain only whitespace.
- Maximum 100 characters.

Content:
- Must not be empty.
- Must not contain only whitespace.
- Maximum 10000 characters.

Note ID:
- Validate MongoDB ObjectId format.
- Return a proper error for invalid IDs.
- Return 404 when the note does not exist.

Never rely only on frontend validation.

## 7. Error Handling

Implement centralized Express error handling.

Handle:
- MongoDB connection errors.
- Invalid request data.
- Invalid MongoDB IDs.
- Missing notes.
- Database operation failures.
- Unexpected server errors.

Do not expose stack traces or sensitive internal details in production responses.

Log useful debugging information on the server.

## 8. Security and Configuration

- Store MongoDB URI in .env.
- Store server PORT in .env.
- Use dotenv.
- Configure CORS appropriately.
- Never commit .env.
- Provide .env.example.
- Never hardcode credentials.
- Do not expose database connection strings to React.

## 9. Code Quality

- Use async/await.
- Keep controllers focused.
- Use reusable error-handling logic.
- Avoid duplicate database queries.
- Use meaningful variable names.
- Keep API routes organized.
- Handle rejected promises.
- Avoid unnecessary dependencies.

## 10. Backend Restrictions

Do not implement:
- Authentication.
- JWT.
- User roles.
- Authorization.
- AI APIs.
- File uploads.
- WebSockets.
- Payment integration.
- Unrequested business logic.

## 11. Backend Completion Criteria

The backend is complete when:

- Express server starts successfully.
- MongoDB connects successfully.
- All required endpoints work.
- CRUD operations persist data.
- Search returns correct results.
- Invalid inputs are rejected.
- Invalid IDs are handled.
- Missing notes return 404.
- Errors return consistent JSON responses.

Test every endpoint before declaring the backend complete.
