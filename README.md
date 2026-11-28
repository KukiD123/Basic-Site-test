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

## Firestore (shared lines)

Collection: `lines` with fields `text` (string) and `createdAt` (timestamp).

Demo security rules (Firestore → **Rules** → **Publish**):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /lines/{lineId} {
      allow read, create: if true;
    }
  }
}
```

Tighten later with [Authentication](https://firebase.google.com/docs/auth) and stricter rules.