# Security Specification for ASCEND

## Data Invariants
1. A workout must belong to the authenticated user (`userId == auth.uid`).
2. Workout exercise names must be from a predefined list (Push-ups, Pull-ups, Dips, Squats, Planks).
3. Users can only modify their own profile, workouts, and PRs.
4. Leaderboard entries are public for reading but only modifiable if the user matches the `userId`.
5. Timestamps like `createdAt` and `timestamp` must be server-validated.

## The Dirty Dozen Payloads

1. **Identity Spoofing**: Attempt to create a workout for another user.
2. **Ghost Fields**: Attempt to add `isAdmin: true` to a user profile.
3. **Negative Reps**: Attempt to log -10 reps for push-ups.
4. **Huge Payload**: Attempt to inject 1MB string into workout notes.
5. **Future PR**: Attempt to set a PR date in the future.
6. **Fake Streak**: Attempt to update `streakCount` to 9999 without verification.
7. **Orphaned Workout**: Attempt to create a workout for a user ID that doesn't exist.
8. **Impersonate on Leaderboard**: Attempt to update someone else's leaderboard entry.
9. **No Auth Write**: Attempt to write to `users` collection without being signed in.
10. **Shadow PR**: Attempt to update a PR value but keep the old date.
11. **Malicious ID**: Attempt to use `../malicious/path` as a document ID.
12. **Status Bypass**: Attempt to finish a workout that hasn't started (if we used status).

## Test Runner (Logic Check)
- `PERMISSION_DENIED` for all non-owner writes to `/users/{userId}/**/*`.
- `PERMISSION_DENIED` for writes with mismatched `userId` field.
- `PERMISSION_DENIED` for non-server-validated timestamps.

## Red Team Analysis Report
| Collection | Identity Spoofing | State Shortcutting | Resource Poisoning |
| :--- | :--- | :--- | :--- |
| users | BLOCKED | BLOCKED | BLOCKED |
| workouts | BLOCKED | BLOCKED | BLOCKED |
| prs | BLOCKED | BLOCKED | BLOCKED |
| leaderboards | BLOCKED | N/A | BLOCKED |
