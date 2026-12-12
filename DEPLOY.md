# Going live — TSG website on Hostinger KVM 2

Everything runs on **one VPS**: the website (Node.js), the database (PostgreSQL), the photos/videos/CVs, and the backups. The domain stays at GoDaddy; only its DNS points to the VPS.

```
Visitor ──HTTPS──▶ nginx (ports 80/443) ──▶ Node app (127.0.0.1:5173) ──▶ PostgreSQL (localhost:5432)
                                                     └──▶ files in /var/www/tsg/server/uploads, /applications
```

Only ports 22 (SSH), 80 and 443 are open. The app port and the database are not reachable from the internet.

---

## 0. Before pushing (on your PC)

1. **Revoke the old Gmail App Passwords** for career@ and admissions@ at https://myaccount.google.com/apppasswords. They were in `.env.example`, which is tracked by git; if it was ever pushed, they are in the GitHub history. Create new ones and keep them for step 4.
2. Commit and push to `main`. Check that GitHub has `deploy/`, `DEPLOY.md`, `server/uploads/` (the photos) and `server/data/content.json`.
3. Your local `.env` is **not** pushed (it is in `.gitignore`). That is correct.

## 1. Buy the VPS (Hostinger hPanel)

- Plan: **KVM 2**. OS: **Ubuntu 24.04** (plain OS, no control panel). Location: the one nearest India.
- Set a strong **root password** (store it in your password manager — see "Where credentials live").
- Note the server **IP address**.

## 2. Point the domain (GoDaddy → My Products → tsggurukul.com → DNS)

- Nameservers: **GoDaddy default** (change back if they still point to the old cPanel host).
- `A` record, name `@` → the VPS IP (delete the "Parked" or old IP record).
- `CNAME` record, name `www` → `@`.

Do this first; it can take from a few minutes to a few hours to update.

## 3. Run the setup script on the VPS

From your PC (PowerShell or Windows Terminal):

```bash
ssh root@YOUR_VPS_IP
curl -fsSLO https://raw.githubusercontent.com/YOUR_ORG/YOUR_REPO/main/deploy/setup-server.sh   # public repo
# private repo: copy deploy/setup-server.sh to the server with WinSCP instead
bash setup-server.sh git@github.com:YOUR_ORG/YOUR_REPO.git tsggurukul.com
```

The script:
- installs Node.js 22, PostgreSQL, nginx, certbot and the firewall
- creates a `tsg` user (the site never runs as root)
- shows a **GitHub deploy key**: add it in GitHub → repo → Settings → Deploy keys (read-only), then press Enter
- downloads the code to `/var/www/tsg`
- creates the database `tsg` with a **random password** and writes it into `/var/www/tsg/.env`
- asks you to choose the **admin panel password**
- builds the site, starts it as a service, configures nginx, schedules daily backups
- gets the HTTPS certificate if the domain already points to the server (otherwise it prints the command to run later)

On first start the site copies the page content and media library from the JSON files into PostgreSQL automatically.

## 3b. Copy your local database and CVs to the server

Your PC runs the site on PostgreSQL (`localhost:5433`, database `tsg`), so the latest page content, photo assignments, careers and enquiries are **in that database**, not in `server/data/*.json`. Copy it across once, right after step 3.

On your PC (PowerShell, in the project folder). Use the PostgreSQL version folder you have installed:
```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -h localhost -p 5433 -U tsg_app -d tsg --clean --if-exists --no-owner --no-privileges -f tsg-local.sql
scp tsg-local.sql root@YOUR_VPS_IP:/root/
scp -r server\applications root@YOUR_VPS_IP:/root/
```
(`pg_dump` asks for the local database password, the one in your local `.env`.)

On the VPS:
```bash
systemctl stop tsg
psql "$(grep '^DATABASE_URL=' /var/www/tsg/.env | cut -d= -f2-)" -f /root/tsg-local.sql
cp -n /root/applications/* /var/www/tsg/server/applications/ 2>/dev/null; chown -R tsg:tsg /var/www/tsg/server/applications
systemctl start tsg
rm -rf /root/tsg-local.sql /root/applications
```
A few `ERROR` lines about settings such as `transaction_timeout` are harmless if your PC has a newer PostgreSQL than the server. Then open the site and check the photos and pages. Delete test enquiries/applications in the admin panel. Delete `tsg-local.sql` from your PC too: it contains personal data.

## 4. Add the email passwords

```bash
nano /var/www/tsg/.env        # fill SMTP_CAREERS_PASS, SMTP_ADMISSIONS_PASS, SMTP_FEEDBACK_USER/PASS
systemctl restart tsg
```

## 5. Check the live site

- [ ] https://tsggurukul.com and https://www.tsggurukul.com open with the padlock
- [ ] `/admin` login works with the new password
- [ ] Admin › Careers › **Send test email** arrives
- [ ] One test enquiry, application and feedback arrive by email and show in the admin panel (delete them afterwards)
- [ ] Submit `https://www.tsggurukul.com/sitemap.xml` in Google Search Console

## Everyday commands (on the VPS, as root)

| Task | Command |
|---|---|
| Publish the latest `main` from GitHub | `tsg-update` (backs up first) |
| Restart the site | `systemctl restart tsg` |
| See live logs | `journalctl -u tsg -f` |
| Back up now | `tsg-backup` |
| Change settings | `nano /var/www/tsg/.env` then `systemctl restart tsg` |
| Renew HTTPS | automatic (certbot timer) |

---

## Where things are stored (all on the VPS)

| What | Where |
|---|---|
| Website code | `/var/www/tsg` (from GitHub) |
| Database: page content, media list, enquiries, applications, feedback, careers, reminders | PostgreSQL database `tsg` (data files in `/var/lib/postgresql`) |
| Photos, videos, PDFs uploaded in the admin | `/var/www/tsg/server/uploads/` |
| CV PDFs from job applications | `/var/www/tsg/server/applications/` (private, never served publicly) |
| Daily backups (database dump + files), 14 days | `/var/backups/tsg/` |

Download the newest backup files to a PC or Google Drive at least weekly (WinSCP → `/var/backups/tsg`). A backup that exists only on the server is lost with the server. The backup includes `.env`, so keep downloaded copies private.

## Where credentials live

| Credential | Lives in | Also keep a copy in |
|---|---|---|
| Admin panel password | `/var/www/tsg/.env` → `ADMIN_PASSWORD` | School password manager |
| Admin session secret | `.env` → `ADMIN_SECRET` (generated) | not needed |
| Database password | `.env` → `DATABASE_URL` (generated) | password manager (needed only for restores/moves) |
| Gmail App Passwords | `.env` → `SMTP_*_PASS` | can be recreated in Google any time |
| VPS root password / SSH | Hostinger hPanel | password manager |
| GitHub deploy key | `/home/tsg/.ssh/id_ed25519` on the VPS (read-only access) | not needed — make a new one if lost |
| GoDaddy (domain/DNS) login | GoDaddy account | password manager |

Rules: `.env` is readable only by the `tsg` user (chmod 600) and is never committed. Never put passwords in `.env.example`, GitHub, WhatsApp or email. Use a password manager (Bitwarden, 1Password, or Google Password Manager on the school account) shared with the people who need it.

## Restoring from a backup

```bash
systemctl stop tsg
runuser -u postgres -- pg_restore --clean --if-exists -d tsg /var/backups/tsg/db_YYYY-MM-DD_HHMM.dump
tar -xzf /var/backups/tsg/files_YYYY-MM-DD_HHMM.tar.gz -C /var/www/tsg
chown -R tsg:tsg /var/www/tsg
systemctl start tsg
```
