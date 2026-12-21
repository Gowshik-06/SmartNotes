import NoteCard from './NoteCard';

function NotesGrid({ notes, onEdit, onDelete }) {
  return (
    <section className="notes-grid" aria-label="Saved notes">
      {notes.map((note, index) => (
        <NoteCard
          key={note._id}
          note={note}
          colorIndex={index}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </section>
  );
}

export default NotesGrid;
