# Deployment Guide: GlobeHost cPanel (tamil.taise.in)

This project includes an automated **GitHub Actions FTP deployment workflow** at `.github/workflows/deploy.yml` that builds the Vite app (`npm ci && npm run build`) and uploads `dist/` (including `.htaccess`, `sitemap.xml`, and `robots.txt`) whenever you push to `main`.

---

## 1. Automated Deployment via GitHub Actions (Recommended)

### Step A: Create an FTP Account in GlobeHost cPanel
1. Log in to **GlobeHost cPanel**.
2. Go to **Files → FTP Accounts**.
3. Create an FTP account (or use an existing one):
   - **Directory**: Point it directly to your subdomain's document root (typically `public_html/tamil` or `public_html/tamil.taise.in`).
   - Note the **full FTP username** (usually `something@taise.in`), **password**, and **FTP server hostname** shown under *Configure FTP Client*.

### Step B: Add GitHub Repository Secrets
In your GitHub repository, go to **Settings → Secrets and variables → Actions → New repository secret**, and add:

| Secret Name | Required | Example Value | Notes |
| :--- | :---: | :--- | :--- |
| `FTP_SERVER` | Yes | `ftp.taise.in` | Or the exact cPanel server hostname (preferred for FTPS TLS validation) |
| `FTP_USERNAME` | Yes | `deploy@taise.in` | Full FTP username from cPanel |
| `FTP_PASSWORD` | Yes | `••••••••` | FTP account password |
| `FTP_SERVER_DIR` | Optional | `./` or `/public_html/tamil/` | Must end with `/`. Leave unset (`./`) if the FTP account is already rooted inside `tamil.taise.in` |
| `FTP_PORT` | Optional | `21` | Defaults to `21` |
| `FTP_PROTOCOL` | Optional | `ftps` | Defaults to `ftps`; can be set to `ftps-legacy` or `ftp` if required by your host |

> **Tip:** The workflow excludes `.well-known/**` and `cgi-bin/**` so cPanel AutoSSL (Let's Encrypt) renewals are never disturbed.

### Step C: Trigger Deployment
- Push any commit to the `main` branch, **or**
- Go to **Actions → Deploy to GlobeHost cPanel (FTP) → Run workflow** to deploy manually.

> **Troubleshooting FTPS certificate mismatch:** If the FTP step fails with a TLS hostname error when using `ftp.taise.in`, replace `FTP_SERVER` with the exact server hostname shown on the right side of cPanel (or under *FTP Accounts → Configure FTP Client*).

---

## 2. Manual Upload Fallback

If you ever want to upload manually:
1. Run `npm run build`.
2. In cPanel **File Manager**, open **Settings** (top right) and check **Show Hidden Files (dotfiles)** so `.htaccess` is included.
3. Zip the **contents** inside `dist/` (not the `dist` folder itself), upload it to the `tamil.taise.in` document root, and click **Extract**.

---

## 3. Google Search Console & SEO Verification

1. Go to [Google Search Console](https://search.google.com/search-console).
2. Add your property: `https://tamil.taise.in/`
3. Open **Sitemaps**, enter `sitemap.xml`, and click **Submit**.
4. Request indexing for `https://tamil.taise.in/`.
