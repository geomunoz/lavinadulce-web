# Security Specification — Pastelería La Viña Dulce (Firestore)

## 1. Data Invariants
1. **Default Deny**: All unspecified Firestore paths deny read and write access (`match /{document=**} { allow read, write: if false; }`).
2. **Owner-Only Admin Access**: Only verified administrator accounts (`exists(/databases/$(database)/documents/admins/$(request.auth.uid))` or verified bootstrapped owner email `geomunoz@gmail.com` with `request.auth.token.email_verified == true`) can read or write `/adminNotes/{noteId}`.
3. **Strict Ownership & Immutability**: Every `AdminNote` must declare `ownerUid == request.auth.uid`; `ownerUid` and `createdAt` cannot be modified on update.
4. **Server Timestamps**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Bounded Payloads & IDs**: All document IDs (`uid`, `noteId`) match `^[a-zA-Z0-9_-]+$` (`<= 128` chars), `title` is `1..160` chars, optional `details` is `<= 600` chars, optional `dueDate` matches `^(\d{4}-\d{2}-\d{2})?$`, and shadow/extra keys are rejected via `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/list on `/adminNotes`.
2. Signed-in non-admin user attempting `create` on `/adminNotes/note1`.
3. Bootstrapped admin email with `email_verified: false` (spoofing test).
4. Admin attempting to set `ownerUid` to another user's UID on create.
5. Admin submitting extra shadow field `{ isPublic: true }` on create.
6. Admin submitting oversized `title` (> 160 chars) or `details` (> 600 chars).
7. Admin submitting invalid `noteId` (`note$bad/id` or > 128 chars).
8. Admin forging `createdAt` or `updatedAt` instead of `serverTimestamp()`.
9. Admin mutating immutable `ownerUid` or `createdAt` during `update`.
10. Admin submitting invalid `dueDate` format (`"tomorrow"`).
11. Unprivileged user reading `/admins/{uid}` or escalating role by writing `/admins/{ownUid}`.
12. Querying `/adminNotes` without scoping to `ownerUid == request.auth.uid` (list enforcement).
