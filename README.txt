KINTSU
Run locally:  python -m http.server 8000   then open http://localhost:8000
Install: host on HTTPS (see below), open it, then Install / Add to Home Screen.
After editing the app, change the cache name in sw.js (e.g. kintsu-v17 to kintsu-v18) so devices update.
Backups and sync files still start with "leafline-" so older backups keep working.

GITHUB PAGES
1. github.com > New repository. Name it e.g. kintsu. Public. Create.
2. Add file > Upload files. Drag in the UNZIPPED contents (index.html at the top level, not inside a folder). Commit.
3. Settings > Pages > Source: "Deploy from a branch", Branch: main, folder: / (root). Save.
4. After a minute your app is at https://USERNAME.github.io/kintsu/

GOOGLE DRIVE SYNC
1. console.cloud.google.com: create a project. APIs & Services > Library > enable "Google Drive API".
2. Google Auth Platform > Get started: app name Kintsu, your email, Audience "External".
3. Data Access > Add scope: https://www.googleapis.com/auth/drive.appdata
4. Clients > Create client > Web application. Authorized JavaScript origins: https://USERNAME.github.io (no path, no trailing slash).
5. Copy the Client ID. In Kintsu: Settings > Google Drive sync > paste > Sync now.
6. While the app is in Testing, add your Google address under Audience > Test users. To let others use it, press "Publish app".

CHANGES
See CHANGES.md for what changed in each version. Add an entry there on every update.

FREEING GOOGLE DRIVE SPACE
Settings > Storage cleanup > "Find unused files", then "Free Drive space". Only outdated copies are removed.
