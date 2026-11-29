# Basic-Site-test

Minimal HTML page for testing GitHub connectivity and [GitHub Pages](https://docs.github.com/en/pages).

## GitHub Pages

1. Open the repo on GitHub → **Settings** → **Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose branch **main**, folder **/ (root)**, then **Save**.
4. After a minute or two, open the site URL shown on that settings page.

## Local preview

```bash
python3 -m http.server 4129 --bind 127.0.0.1
```

Then open `http://127.0.0.1:4129`.

## Firebase Auth (required for lines)

In [Firebase Console](https://console.firebase.google.com/) → **Build** → **Authentication** → **Sign-in method**:

1. Enable **Google** only (pick a support email).
2. Disable **Email/Password** if you want Google as the only sign-in method.

**Authorized domains** (Authentication → **Settings** → **Authorized domains**):

- `kukid123.github.io` must be listed (add it if missing).

Create a test user with **Create account** on the site, or use Google.

## Firestore (tasks + user approval)

**`lines`** — tasks: `text`, `listId` (category document id; legacy `chores` maps to `todo`), `images` (`[{ path, url, thumbPath, thumbUrl }]`), `createdAt`, `authorId`, `authorEmail`, `completed`, `deleted` (soft hide), `deletedAt`.

**`categories`** — home lists: document id = `listId` on tasks. Fields: `title`, `icon` (app icon key), `titleUpper` (bool), `order` (number), `createdAt`, optional `createdBy`. On first load, if the collection is empty, the app seeds Shopping / TO-DO / BOOKMARKS. Tap a card to open; long-press to edit name or icon or delete. Delete is allowed only when the category has no **active** tasks (not completed and not soft-deleted); completed or deleted tasks do not block delete.

**Storage** — path `task-images/{listId}/{taskId}/{fileName}`; rules require approved users; images ≤ 3 MB.

**`users`** — document ID = Firebase Auth `uid`: `email`, `approved` (bool), `isAdmin` (bool), `createdAt`.

New sign-ins create `users/{uid}` with `approved: false`. Only `approved: true` users can use tasks. Admins (`isAdmin: true`) see **Approve users** in the app.

**First administrator (one time):** Firebase Console → Firestore → **`users`** → find your UID doc (sign in once if missing) → set `approved: **true**`, `isAdmin: **true**`.

Rules (Firestore → **Rules** → **Publish**):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() {
      return request.auth != null;
    }
    function myUser() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid));
    }
    function isApproved() {
      return signedIn() && myUser().data.approved == true;
    }
    function isAdmin() {
      return signedIn() && myUser().data.isAdmin == true;
    }

    match /users/{userId} {
      allow read: if signedIn() && (request.auth.uid == userId || isAdmin());
      allow create: if signedIn()
        && request.auth.uid == userId
        && request.resource.data.approved == false
        && request.resource.data.isAdmin == false
        && request.resource.data.email is string;
      allow update: if isAdmin();
    }

    match /lines/{lineId} {
      allow read, create, update, delete: if isApproved();
    }

    match /categories/{categoryId} {
      allow read, create, update, delete: if isApproved();
    }
  }
}
```