
# SMART NOTES – PROJECT RULES

## 1. Project Identity

Project Name: Smart Notes
Project Title: Smart Notes – Personal Notes Management Application
Project Type: Full-Stack Web Application
Architecture: MERN Stack

## 2. Project Objective

Develop a simple, fully functional personal note management application.

Users must be able to:
- Create notes.
- View saved notes.
- Edit existing notes.
- Delete notes.
- Search notes by title.

The application must have a modern, professional frontend and a reliable backend connected to MongoDB.

The primary goal is correctness, simplicity, maintainability and successful execution.

## 3. Mandatory Technology Stack

Frontend:
- React.js
- Vite
- JavaScript
- CSS

Backend:
- Node.js
- Express.js

Database:
- MongoDB
- Mongoose

API Communication:
- Axios

Icons:
- Lucide React

Development:
- VS Code
- Frigga Code0 AI Extension
- Git and GitHub

Do not introduce another frontend framework, backend framework or database.

## 4. Strict Feature Scope

Only implement these five core features:

1. Create Note
2. View Notes
3. Edit Note
4. Delete Note
5. Search Notes by Title

Do not add:
- User authentication or registration.
- AI-powered note generation.
- AI summaries.
- Image or file uploads.
- Real-time collaboration.
- Sharing functionality.
- Notification systems.
- Complex dashboards.
- Unnecessary settings pages.
- Unrequested features.

Do not expand the project scope without explicit approval.

## 5. Design Philosophy

The application must have a modern, polished SaaS appearance.

Design direction:
- Minimalist and professional.
- Clean editorial aesthetic.
- Warm off-white background.
- White note cards.
- Subtle pastel card backgrounds.
- Dark charcoal typography.
- Consistent spacing and alignment.
- Rounded corners.
- Subtle shadows.
- Minimal Lucide icons.
- Smooth and restrained hover effects.

Avoid:
- Plain unstyled HTML interfaces.
- Excessive gradients.
- Excessive animations.
- Cluttered layouts.
- Unnecessary decorative elements.
- Inconsistent colors and typography.

## 6. Development Rules

- Follow the MERN architecture.
- Keep frontend and backend separate.
- Write readable and maintainable code.
- Use reusable React components.
- Follow separation of concerns.
- Keep API routes and controllers separate.
- Use Mongoose models for database operations.
- Use environment variables for configuration.
- Handle errors properly.
- Validate all user inputs.
- Never use mock data as a replacement for MongoDB.
- Do not hardcode database credentials.
- Never commit .env files.

## 7. Code Modification Rules

Before modifying existing code:

1. Inspect the existing project structure.
2. Read the relevant instruction files inside agents/.
3. Understand the existing implementation.
4. Identify the files that actually need modification.

While modifying:
- Preserve existing working functionality.
- Avoid unnecessary file changes.
- Do not rewrite working modules without a valid reason.
- Do not duplicate existing components or API logic.
- Do not introduce unnecessary dependencies.
- Do not change the approved architecture.

After modifying:
- Explain the changes.
- Identify modified and created files.
- Verify the affected functionality.
- Report any remaining issues honestly.

## 8. Development Workflow

Develop incrementally in the following order:

Phase 1: Project Setup
Phase 2: MongoDB Integration
Phase 3: Backend REST APIs
Phase 4: React Frontend
Phase 5: Frontend-Backend Integration
Phase 6: Testing and Bug Fixing
Phase 7: Documentation and GitHub Submission

Do not skip verification between phases.

## 9. Quality Standards

The final application must:
- Start without errors.
- Connect successfully to MongoDB.
- Perform all five core features correctly.
- Persist data in MongoDB.
- Handle invalid inputs.
- Display meaningful error messages.
- Work on desktop and mobile screens.
- Have no major browser console errors.
- Have no major backend runtime errors.

## 10. Instruction Priority

These project rules are mandatory.

Before every development task, consult:
- project.md
- frontend.md for frontend tasks.
- backend.md for backend tasks.
- tester.md for testing tasks.

If an instruction conflicts with the approved project scope, follow project.md.

Do not independently change project requirements, architecture or technology choices.

Ask for approval before introducing any major change.
