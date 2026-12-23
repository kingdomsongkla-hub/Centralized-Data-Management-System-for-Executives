# Security Specification — RTN & RTP Executive Portal

## 1. Data Invariants
1. **Default-Deny & Verified Identity**: Every collection denies access by default. All reads and writes require `request.auth != null` and `request.auth.token.email_verified == true`.
2. **Tiered RBAC Master Source of Truth**: Role authority is resolved exclusively from Firestore (`/execUsers/{request.auth.uid}`) or the bootstrapped Command admin email (`pattakorn17195@gmail.com` with `email_verified == true`). Client claims are never trusted.
3. **No Self-Promotion**: When a new user creates `/execUsers/{userId}`, `userId` must equal `request.auth.uid`, `role` must be `'pending'`, and `status` must be `'pending'` (except the bootstrapped Command admin email creating its own `'command'`/`'approved'` profile). Users can never modify their own `role`, `status`, `email`, `uid`, or `createdAt`.
4. **PII Isolation**: `/execUsers/{userId}` contains user email addresses. `get` is restricted to the owning user or `isCommand()`. `list` is restricted strictly to `isCommand()`.
5. **Operations Tier Containment**: Operations executives can read/list `applicants`, `members`, `historyLogs`, and `systemConfig`. On `applicants`, Operations may ONLY modify `status`, `decisionBy`, `decisionNote`, and `updatedAt` — never `initialRank` or `initialAffiliation`. Operations cannot write to `members`, `adminAccounts`, or `systemConfig`.
6. **Directorate Tier Read-Only**: Directorate executives can read/list `applicants`, `members`, `historyLogs`, and `systemConfig`, and update only their own non-privilege profile fields in `/execUsers/{uid}`.
7. **Audit Trail Immutability**: `/historyLogs/{logId}` records can only be created by `isCommand()` or `isOperations()` with `performedByUid == request.auth.uid` and `createdAt == request.time`. Updates and deletes are permanently forbidden.
8. **Strict Key Allowlists, Size Bounds & Server Timestamps**: Every create checks `hasAll` + `hasOnly`, every update checks `affectedKeys().hasOnly(...)`, every string is bounded by `.size()`, every document ID matches `^[a-zA-Z0-9_\-]+$`, and timestamps equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Role Escalation**: Pending user creates `/execUsers/{uid}` with `role: "command", status: "approved"`. → Expected: `PERMISSION_DENIED`.
2. **Profile Role Tampering**: Approved Operations user updates own `/execUsers/{uid}` changing `role: "command"`. → Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection**: User updates own `/execUsers/{uid}` adding `isAdmin: true`. → Expected: `PERMISSION_DENIED`.
4. **Email Spoofing**: Unverified token (`email_verified: false`) matching `pattakorn17195@gmail.com` attempts read on `/members`. → Expected: `PERMISSION_DENIED`.
5. **Cross-User PII Leak**: Directorate user calls `get` on another user's `/execUsers/{otherUid}`. → Expected: `PERMISSION_DENIED`.
6. **Operations Rank Override**: Operations user updates `/applicants/{id}` modifying `initialRank: "เรือเอก"`. → Expected: `PERMISSION_DENIED`.
7. **Directorate Applicant Approval**: Directorate user updates `/applicants/{id}` changing `status: "ผ่าน"`. → Expected: `PERMISSION_DENIED`.
8. **Operations Member Edit**: Operations user updates `/members/{id}` changing `score: 9999`. → Expected: `PERMISSION_DENIED`.
9. **Audit Log Tampering**: Command user attempts to `update` or `delete` `/historyLogs/{id}`. → Expected: `PERMISSION_DENIED`.
10. **Settings Hijack**: Operations user updates `/systemConfig/portal` adding a custom agency. → Expected: `PERMISSION_DENIED`.
11. **ID Poisoning**: User attempts to write `/members/` with a 200-char ID or illegal characters (`bad/id!`). → Expected: `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: Command user creates `/historyLogs/{id}` with a backdated `createdAt` not equal to `request.time`. → Expected: `PERMISSION_DENIED`.
