import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import {
  createAdminNote,
  deleteAdminNote,
  subscribeToAdminNotes,
  toggleAdminNote,
  type AdminNoteItem,
} from '../../lib/firestore-notes';

export function WorkshopNotesPanel() {
  const { firebaseUser, loading: authLoading } = useAuth();
  const [notes, setNotes] = useState<AdminNoteItem[]>([]);
  const [notesLoading, setNotesLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [details, setDetails] = useState('');
  const [saving, setSaving] = useState(false);

  const uid = firebaseUser?.uid ?? null;

  useEffect(() => {
    if (authLoading || !uid) {
      return;
    }
    setNotesLoading(true);
    const unsubscribe = subscribeToAdminNotes(
      uid,
      (items) => {
        setNotes(items);
        setNotesLoading(false);
        setError(null);
      },
      (msg) => {
        setError(msg);
        setNotesLoading(false);
      }
    );
    return unsubscribe;
  }, [authLoading, uid]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      await createAdminNote({
        title,
        dueDate: dueDate || undefined,
        details: details || undefined,
      });
      setTitle('');
      setDueDate('');
      setDetails('');
    } catch (err) {
      setError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'No se pudo guardar la nota.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(note: AdminNoteItem) {
    setError(null);
    try {
      await toggleAdminNote(note.id, note.completed);
    } catch {
      setError('No se pudo actualizar la nota.');
    }
  }

  async function handleDelete(noteId: string) {
    setError(null);
    try {
      await deleteAdminNote(noteId);
    } catch {
      setError('No se pudo eliminar la nota.');
    }
  }

  return (
    <div className="bg-white rounded-xl border border-[#C59B5F]/25 p-5 sm:p-6 space-y-5">
      <div>
        <h2 className="font-serif text-2xl text-[#3D241C]">Notas de taller</h2>
        <p className="text-xs text-[#6D5851] mt-0.5">
          Recordatorios rápidos sincronizados entre tus dispositivos para pedidos y horneado.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#FCEAF2] border border-[#EC6BA9]/45 text-xs text-[#3D241C]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid sm:grid-cols-12 gap-3 items-start">
        <div className="sm:col-span-5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={160}
            required
            placeholder="Ej. Comprar frutos rojos para sábado"
            className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg border border-[#C59B5F]/35 bg-[#FDFBFA] text-sm text-[#3D241C] focus:outline-none focus:border-[#1DB5ED]"
          />
        </div>
        <div className="sm:col-span-3">
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-label="Fecha recordatorio"
            className="w-full px-3 py-2.5 min-h-[42px] rounded-lg border border-[#C59B5F]/35 bg-[#FDFBFA] text-sm text-[#3D241C] focus:outline-none focus:border-[#1DB5ED]"
          />
        </div>
        <div className="sm:col-span-2">
          <input
            type="text"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            maxLength={600}
            placeholder="Detalle (opcional)"
            className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg border border-[#C59B5F]/35 bg-[#FDFBFA] text-sm text-[#3D241C] focus:outline-none focus:border-[#1DB5ED]"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={saving || !title.trim()}
            className="w-full btn-brand-sky px-4 py-2.5 min-h-[42px] rounded-lg text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{saving ? 'Guardando' : 'Agregar'}</span>
          </button>
        </div>
      </form>

      {notesLoading ? (
        <div className="space-y-2.5">
          {[1, 2].map((i) => (
            <div key={i} className="h-11 bg-[#FDFBFA] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : notes.length === 0 ? (
        <p className="text-sm text-[#6D5851] py-4 text-center">
          No hay notas pendientes en el taller.
        </p>
      ) : (
        <ul className="divide-y divide-[#C59B5F]/15">
          {notes.map((note) => (
            <li key={note.id} className="py-3 flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => handleToggle(note)}
                className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer group"
              >
                {note.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-[#1DB5ED] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-5 h-5 text-[#C59B5F] group-hover:text-[#1DB5ED] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      note.completed ? 'line-through text-[#6D5851]' : 'text-[#3D241C]'
                    }`}
                  >
                    {note.title}
                  </p>
                  {(note.dueDate || note.details) && (
                    <p className="text-xs text-[#6D5851] mt-0.5 break-words">
                      {[note.dueDate, note.details].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleDelete(note.id)}
                aria-label={`Eliminar nota: ${note.title}`}
                className="p-2 text-[#6D5851] hover:text-[#EC6BA9] rounded-lg transition-colors cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
