# Firestore Security Specification (Phase 0)

## Data Invariants
1. **Student Workspace Isolation (`/students/{userId}`)**: A student workspace document belongs strictly to one authenticated, email-verified user (`uid == request.auth.uid == userId`). No user may read, list, create, update, or delete another student's PII (`email`) or workspace data.
2. **Immutable Ownership & Server Timestamps**: `uid` and `createdAt` cannot be modified after creation; `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
3. **Bounded Payloads**: All strings (`uid`, `email`, `displayName`) and arrays/maps (`planner.exams`, `planner.tasks`, `planner.att`, `gpa.saved`, `scheduleNotes`) enforce strict size limits and field allowlists (`hasAll`/`hasOnly`).
4. **Admin-Only Shared Hub & Role Management (`/admins/{userId}`, `/hub_public/{docId}`)**: Only verified admins (`request.auth.token.email_verified == true` and either the bootstrapped admin email or an existing `/admins/{uid}` document) may write to `/admins` or `/hub_public`.
5. **No Blanket Reads or Lists**: All private collections forbid `list` queries (`allow list: if false`) and never use `allow read: if isSignedIn()`.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write to `/students/alice`.
2. Authenticated user `bob` reading `/students/alice` (PII leak attempt).
3. Authenticated user `alice` writing `/students/alice` with `uid: "bob"` (Identity spoofing).
4. Authenticated user `alice` writing with `email_verified: false` (Unverified / Email spoof attack).
5. Shadow-field injection (`isAdmin: true`, `role: "admin"`, `verified: true`) on `/students/alice`.
6. Client-forged timestamp (`updatedAt: "2020-01-01T00:00:00Z"` instead of `request.time`).
7. Updating immutable fields (`uid` or `createdAt`) on `/students/alice`.
8. Oversized string/ID poisoning (`userId` > 128 chars or invalid regex `alice/../admin`, `displayName` > 120 chars).
9. Unbounded array injection (`planner.tasks` > 200 entries or `planner.tasks[0]` not a map).
10. Collection scraping via `list` query on `/students`.
11. Non-admin student attempting to promote themselves by creating `/admins/bob`.
12. Non-admin student modifying `/hub_public/live_state` notices or routine.
