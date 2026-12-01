import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

export async function verifyOrBindOwnerAdmin(
  uid: string,
  email: string,
  displayName?: string | null
) {
  const normalizedEmail = email.trim().toLowerCase();
  try {
    const existingAdmins = await db.select().from(users).limit(1);

    if (existingAdmins.length === 0) {
      const inserted = await db
        .insert(users)
        .values({
          uid,
          email: normalizedEmail,
          displayName: displayName ?? null,
          role: 'OWNER_ADMIN',
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: {
            email: normalizedEmail,
            displayName: displayName ?? null,
            updatedAt: new Date(),
          },
        })
        .returning();

      return { authorized: true as const, admin: inserted[0] };
    }

    const owner = existingAdmins[0];
    if (owner.uid === uid || owner.email.toLowerCase() === normalizedEmail) {
      if (owner.uid !== uid || (displayName && owner.displayName !== displayName)) {
        const updated = await db
          .update(users)
          .set({
            uid,
            displayName: displayName ?? owner.displayName,
            updatedAt: new Date(),
          })
          .where(eq(users.id, owner.id))
          .returning();
        return { authorized: true as const, admin: updated[0] };
      }
      return { authorized: true as const, admin: owner };
    }

    return { authorized: false as const, admin: null };
  } catch (error) {
    console.error('Database query failed during admin verification:', error);
    throw new Error('No se pudo verificar el acceso administrativo.', { cause: error });
  }
}

export async function updateAuthorizedAdminEmail(adminId: number, newEmail: string) {
  const normalized = newEmail.trim().toLowerCase();
  try {
    const updated = await db
      .update(users)
      .set({
        email: normalized,
        updatedAt: new Date(),
      })
      .where(eq(users.id, adminId))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    console.error('Database query failed updating admin email:', error);
    throw new Error('No se pudo actualizar el correo del administrador.', { cause: error });
  }
}
