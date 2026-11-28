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

1. Enable **Email/Password** (Email link not required).
2. Enable **Google** (pick a support email).

**Authorized domains** (Authentication → **Settings** → **Authorized domains**):

- `kukid123.github.io` must be listed (add it if missing).

Create a test user with **Create account** on the site, or use Google.

## Firestore (shared tasks)

Collection: `lines` with fields `text`, `createdAt`, `authorId`, `authorEmail`, `completed` (boolean).

Rules with sign-in required (Firestore → **Rules** → **Publish**):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /lines/{lineId} {
      allow read, create, update, delete: if request.auth != null;
    }
  }
}
```