
# SMART NOTES – TESTING AND QUALITY ASSURANCE RULES

## 1. Testing Objective

Ensure that Smart Notes works correctly from frontend to backend and MongoDB.

Prioritize functional correctness, stable API integration and error-free execution.

Do not mark a feature as complete without testing it.

## 2. Testing Scope

Test only the approved project functionality:

1. Create Note.
2. View Notes.
3. Edit Note.
4. Delete Note.
5. Search Notes by Title.

Also verify frontend-backend integration and database persistence.

## 3. Backend API Testing

Test all endpoints:

- POST /api/notes
- GET /api/notes
- GET /api/notes/:id
- PUT /api/notes/:id
- DELETE /api/notes/:id
- GET /api/notes?search=keyword

Use Postman or another API testing tool.

Verify:
- Correct HTTP status codes.
- Correct JSON responses.
- Correct database operations.
- Proper validation.
- Proper error handling.

## 4. Functional Test Cases

### Create Note
- Create a note with valid title and content.
- Verify that the note appears in MongoDB.
- Verify that the note appears on the dashboard.
- Test empty title.
- Test empty content.
- Test maximum character limits.

### View Notes
- Verify all saved notes are displayed.
- Verify correct note information.
- Verify empty state when no notes exist.
- Verify data remains after server restart.

### Edit Note
- Edit an existing note.
- Verify updated information in MongoDB.
- Verify updated information on the dashboard.
- Test updating a nonexistent note.

### Delete Note
- Delete an existing note.
- Verify it is removed from MongoDB.
- Verify it disappears from the dashboard.
- Test deleting a nonexistent note.

### Search Notes
- Search using an existing title.
- Search using partial title text.
- Search using a nonexistent title.
- Verify that matching results are displayed.
- Verify that search is case-insensitive.

## 5. Frontend Testing

Verify:
- Dashboard loads correctly.
- Note cards display properly.
- Create form works.
- Edit form loads existing information.
- Delete confirmation works.
- Search input works.
- Loading states appear correctly.
- Error messages are understandable.
- Empty states appear correctly.
- Responsive layouts work.

Check browser console for errors.

## 6. Integration Testing

Verify the complete application workflow:

1. Start MongoDB.
2. Start the backend server.
3. Start the React frontend.
4. Create a note through the UI.
5. Verify that it is saved in MongoDB.
6. Edit the note through the UI.
7. Search for the note.
8. Delete the note.
9. Verify the deletion in MongoDB.

The application must use actual API requests and database records.

Do not replace failed API integration with hardcoded sample data.

## 7. Bug-Fixing Rules

When a bug is identified:

1. Reproduce the issue.
2. Identify the root cause.
3. Inspect the affected code.
4. Make the smallest necessary correction.
5. Retest the affected feature.
6. Verify that previously working features still work.

Do not randomly modify unrelated files.

Do not rewrite working modules to fix a small bug.

Do not hide errors simply to make the application appear functional.

## 8. Regression Testing

After significant changes, recheck:

- Create.
- View.
- Edit.
- Delete.
- Search.
- MongoDB connectivity.
- Frontend-backend communication.

Ensure new changes do not break existing functionality.

## 9. Completion Report

After testing, provide:

- Features tested.
- Tests passed.
- Tests failed.
- Bugs identified.
- Bugs fixed.
- Remaining limitations.

Never claim all tests passed unless they were actually executed.

## 10. Final Quality Requirements

The application must:

- Run without major errors.
- Connect to MongoDB.
- Perform all five core features.
- Persist data correctly.
- Handle invalid inputs.
- Display meaningful error messages.
- Work across supported screen sizes.
- Avoid major browser console errors.
- Avoid major backend runtime errors.

Testing must be based on actual execution, not assumptions.
