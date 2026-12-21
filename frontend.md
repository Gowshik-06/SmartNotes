
# SMART NOTES – FRONTEND DEVELOPMENT RULES

## 1. Frontend Technology

Mandatory:
- React.js
- Vite
- JavaScript
- CSS
- Axios
- Lucide React

Do not introduce:
- TypeScript.
- Next.js.
- Tailwind CSS.
- Bootstrap.
- Material UI.
- Unnecessary UI libraries.

Use standard CSS with reusable class names.

## 2. Design Direction

Build a modern, premium-quality SaaS interface.

The application must look like a professionally designed note-taking product, not a basic CRUD demonstration.

Design style:
- Modern minimalist.
- Clean editorial aesthetic.
- Elegant typography.
- Warm neutral background.
- Subtle pastel note cards.
- Dark charcoal text.
- Consistent spacing.
- Rounded corners.
- Subtle shadows.
- Minimal icons.

## 3. Color System

Use the following consistent palette:

- Main background: #F7F6F2
- Card background: #FFFFFF
- Primary text: #25251F
- Secondary text: #77776F
- Primary button: #292A25
- Border: #E8E6DF
- Soft yellow: #F7E9C9
- Soft green: #E5EDE2
- Soft purple: #E9E4F2
- Soft rose: #F3E4E1

Use pastel colors sparingly for note cards.

Avoid introducing unrelated colors without a design reason.

## 4. Typography

- Prefer Inter as the primary font.
- Use clear font hierarchy.
- Use appropriate font weights.
- Maintain comfortable line heights.
- Ensure text remains readable.
- Avoid excessively large headings.

## 5. Required Application Screens

Only implement the following screens:

### Dashboard

Must contain:
- Smart Notes branding.
- Search bar.
- New Note button.
- Notes grid.
- Note title.
- Note content preview.
- Creation date.
- Edit action.
- Delete action.

### Note Editor

Must contain:
- Note title input.
- Note content textarea.
- Save button.
- Cancel button.

Use a modal or a clean dedicated editor view.
Choose the approach that provides the simplest reliable implementation.

## 6. Component Structure

Use reusable components.

Recommended components:

- Header
- SearchBar
- NotesGrid
- NoteCard
- NoteEditor
- EmptyState
- LoadingState

Keep page-level logic separate from reusable UI components.

Do not create unnecessary components.

## 7. Functional Requirements

All frontend operations must connect to the actual backend.

- Fetch notes from the API.
- Display saved notes.
- Create new notes.
- Edit existing notes.
- Delete notes.
- Search notes by title.

Do not use static sample notes as permanent application data.

Temporary design placeholders may be used during development but must be removed or replaced before final testing.

## 8. User Experience

Implement:
- Loading indicators.
- Empty state when no notes exist.
- Friendly success messages.
- Clear error messages.
- Delete confirmation.
- Disabled save button when submitting.
- Form validation feedback.
- Responsive layouts.

Avoid unnecessary popups and notifications.

## 9. Responsive Design

The application must work on:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

Use CSS Grid and Flexbox appropriately.

Ensure note cards resize correctly.
Prevent horizontal overflow.
Maintain comfortable spacing on smaller screens.

## 10. Code Quality

- Use functional React components.
- Use React hooks appropriately.
- Avoid unnecessary state.
- Keep API communication in a separate service module.
- Use meaningful component and variable names.
- Avoid duplicate code.
- Avoid excessive inline styles.
- Keep CSS organized.
- Clean up unused imports and code.

## 11. Frontend Restrictions

Do not add:
- Authentication pages.
- Profile management.
- Complex sidebar navigation.
- AI functionality.
- Rich text editors.
- File attachments.
- Unrequested filters.
- Unnecessary animations.
- Additional application modules.

## 12. Frontend Completion Criteria

The frontend is complete when:

- Dashboard renders correctly.
- Notes load from MongoDB through the backend API.
- Note creation works.
- Note editing works.
- Note deletion works.
- Search works.
- Loading and error states work.
- Responsive layout works.
- No major browser console errors exist.

Before completing any frontend task, verify that the existing design and functionality have not been broken.
