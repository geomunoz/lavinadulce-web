import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export interface AdminNoteItem {
  id: string;
  title: string;
  details?: string;
  dueDate?: string;
  completed: boolean;
  ownerUid: string;
  createdAtMs: number;
}

const NOTES_COLLECTION = 'adminNotes';
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function sanitizeTitle(value: string): string {
  return value.trim().slice(0, 160);
}

function sanitizeDetails(value?: string): string | undefined {
  const trimmed = value?.trim().slice(0, 600);
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

function sanitizeDueDate(value?: string): string | undefined {
  const trimmed = value?.trim().slice(0, 32);
  if (!trimmed) return undefined;
  return DATE_PATTERN.test(trimmed) ? trimmed : undefined;
}

export function subscribeToAdminNotes(
  ownerUid: string,
  onData: (notes: AdminNoteItem[]) => void,
  onError?: (message: string) => void
): () => void {
  const notesQuery = query(
    collection(db, NOTES_COLLECTION),
    where('ownerUid', '==', ownerUid),
    limit(50)
  );

  return onSnapshot(
    notesQuery,
    (snapshot) => {
      const items: AdminNoteItem[] = snapshot.docs.map((snap) => {
        const data = snap.data();
        const createdTs = data.createdAt as Timestamp | undefined;
        return {
          id: snap.id,
          title: typeof data.title === 'string' ? data.title : '',
          details: typeof data.details === 'string' ? data.details : undefined,
          dueDate: typeof data.dueDate === 'string' ? data.dueDate : undefined,
          completed: Boolean(data.completed),
          ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : ownerUid,
          createdAtMs: createdTs?.toMillis ? createdTs.toMillis() : Date.now(),
        };
      });
      items.sort((a, b) => Number(a.completed) - Number(b.completed) || b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      onError?.('No se pudieron sincronizar las notas en Firestore.');
      handleFirestoreError(error, OperationType.LIST, NOTES_COLLECTION);
    }
  );
}

export async function createAdminNote(input: {
  title: string;
  details?: string;
  dueDate?: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Debes iniciar sesión con Google para guardar notas.');
  }

  const title = sanitizeTitle(input.title);
  if (!title) {
    throw new Error('Escribe un título para la nota.');
  }

  const details = sanitizeDetails(input.details);
  const dueDate = sanitizeDueDate(input.dueDate);

  const payload: Record<string, unknown> = {
    title,
    completed: false,
    ownerUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (details !== undefined) payload.details = details;
  if (dueDate !== undefined) payload.dueDate = dueDate;

  try {
    await addDoc(collection(db, NOTES_COLLECTION), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, NOTES_COLLECTION);
  }
}

export async function toggleAdminNote(noteId: string, currentCompleted: boolean): Promise<void> {
  const path = `${NOTES_COLLECTION}/${noteId}`;
  try {
    await updateDoc(doc(db, NOTES_COLLECTION, noteId), {
      completed: !currentCompleted,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAdminNote(noteId: string): Promise<void> {
  const path = `${NOTES_COLLECTION}/${noteId}`;
  try {
    await deleteDoc(doc(db, NOTES_COLLECTION, noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
