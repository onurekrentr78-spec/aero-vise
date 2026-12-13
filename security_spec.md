# AeroVise Firestore Security Specification

## Collections & Access Matrix

1. `/users/{userId}`
   - **Purpose**: Minimal private profile for signed-in Google users.
   - **Read (`get`)**: Owner only (`request.auth.uid == userId` with verified email).
   - **List**: Denied (prevents user enumeration).
   - **Create / Update**: Owner only; enforces exact field allowlist, string length bounds, `uid == userId`, immutable `createdAt`, server-verified `updatedAt == request.time`.
   - **Delete**: Owner only.

2. `/users/{userId}/analyses/{analysisId}`
   - **Purpose**: Cloud-synced wind energy pre-feasibility analyses saved by the signed-in user.
   - **Read (`get`, `list`)**: Owner only (`request.auth.uid == userId` with verified email).
   - **Create / Update**: Owner only; validates exact schema allowlist, coordinate ranges (`lat` in `[-90, 90]`, `lng` in `[-180, 180]`), turbine count bounds (`1..100`), bounded `payloadJson` size (`<= 250000` bytes), immutable `ownerId == request.auth.uid`, immutable `createdAt`, and server `updatedAt == request.time`.
   - **Delete**: Owner only.

3. `/sharedReports/{shareId}`
   - **Purpose**: Read-only shareable pre-feasibility snapshots accessed via direct URL (`?share=<shareId>`).
   - **Read (`get`)**: Publicly readable ONLY by direct document ID when `shareId` is a valid high-entropy identifier (`>= 12` chars).
   - **List**: Explicitly denied (`allow list: if false;`) to prevent bulk scraping.
   - **Create**: Authenticated verified user only; enforces `ownerId == request.auth.uid`, `shareId == documentId`, bounded `payloadJson` (`<= 64000` bytes), and `createdAt == request.time`.
   - **Update / Delete**: Owner only (`resource.data.ownerId == request.auth.uid`).
