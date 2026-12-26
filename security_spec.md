# Security Spec — Sərkərdə 1400 Firestore

## 1. Data Invariants
1. Single-player saves (`/users/{uid}/saves/{saveId}`) belong strictly to `uid`; only the verified owner (`request.auth.uid == uid && email_verified == true`) can read, create, update, or delete them.
2. Per-server multiplayer saves (`/users/{uid}/mpSaves/{roomCode}`) belong strictly to `uid`; `roomCode` must match `^[A-Z0-9]{4,8}$`.
3. Server directory entries (`/mpServers/{roomCode}`) contain zero PII; only published rooms (`isPublished == true`) or the owner's own rooms (`ownerId == request.auth.uid`) may be listed or fetched.
4. Only the owner of an `/mpServers/{roomCode}` document may update or delete it; `ownerId`, `roomCode`, and `createdAt` are immutable.
5. All `createdAt` and `updatedAt` timestamps must equal `request.time`.
6. No shadow/extra fields are allowed on any document (`keys().hasOnly(...)` on every write and `affectedKeys().hasOnly(...)` on every update).

## 2. Dirty Dozen Attack Payloads
1. **Identity Spoofing (Save)**: User A tries writing `/users/userB/saves/singleplayer` with `ownerId: 'userB'`. -> `PERMISSION_DENIED`.
2. **Owner Field Tamper**: User A creates `/users/userA/saves/singleplayer` with `ownerId: 'userB'`. -> `PERMISSION_DENIED`.
3. **Shadow Field Injection (Save)**: User A adds `isAdmin: true` to a save document. -> `PERMISSION_DENIED`.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` tries creating `/mpServers/ABCD1`. -> `PERMISSION_DENIED`.
5. **Unpublished Room Scraping**: User B tries listing `/mpServers` without filtering `isPublished == true` when unpublished rooms exist. -> `PERMISSION_DENIED`.
6. **Foreign Server Hijack**: User B tries updating `serverName` or `isPublished` on User A's `/mpServers/ABCD1`. -> `PERMISSION_DENIED`.
7. **Immutable Field Mutation**: User A tries modifying `createdAt` or `roomCode` on `/mpServers/ABCD1`. -> `PERMISSION_DENIED`.
8. **Fake Timestamp Injection**: User A writes `updatedAt: 2099-01-01T00:00:00Z` instead of `request.time`. -> `PERMISSION_DENIED`.
9. **ID Poisoning**: Client writes to `/mpServers/invalid-lowercase-or-1kb-id...`. -> `PERMISSION_DENIED`.
10. **Value Poisoning**: Client updates `playerCount: 9999` or `phase: 'hacked'` on `/mpServers/ABCD1`. -> `PERMISSION_DENIED`.
11. **Oversized String**: Client sets `serverName` to a 500-char string. -> `PERMISSION_DENIED`.
12. **Blanket Read on Foreign MP Save**: User B tries reading `/users/userA/mpSaves/ABCD1`. -> `PERMISSION_DENIED`.
