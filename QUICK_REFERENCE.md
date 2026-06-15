# ⚡ Quick Reference - ApplyFlow Pro

## 🚀 Start Application (2 Minutes)

### Terminal 1 - Backend
```powershell
cd C:\Users\keerthana\Downloads\apply-flow
mvn spring-boot:run
# Wait for: "Tomcat started on port(s): 8080"
```

### Terminal 2 - Frontend
```powershell
cd C:\Users\keerthana\Downloads\apply-flow\frontend
npm run dev
# Look for: "Local: http://localhost:5174"
```

### Terminal 3 - Database (if not auto-starting)
```powershell
# PostgreSQL must be running
# Windows: Start from Services or Docker
# Check: psql -U postgres -c "SELECT 1"
```

### Open Browser
```
http://localhost:5174
```

---

## 🎯 Common Tasks

### Sync Emails & See Data
1. Click **"Sync Now"** button
2. Wait for spinner to stop
3. Applications appear in Kanban

### Search Applications
1. Type company name in search box
2. Results filter instantly
3. Clear search to see all

### Filter by Status
1. Click status button (Applied, Interview, etc.)
2. Shows only those applications
3. Click "All" to reset

### View Application Details
1. Click any card
2. Modal opens
3. See all details: company, role, confidence, date
4. Click "Close" or outside modal

### Export to CSV
1. Click **"Export CSV"** button
2. File downloads: `ApplyFlow_YYYY-MM-DD.csv`
3. Open in Excel or Sheets

### Logout
1. Click **"Logout"** button
2. Redirects to login page
3. Clear all local data

---

## 🐛 Troubleshooting

### Backend won't start
```
Error: Port 8080 already in use
Solution: 
  netstat -ano | findstr :8080
  taskkill /PID [PID] /F
  mvn spring-boot:run
```

### Frontend won't load
```
Error: Cannot find module
Solution:
  cd frontend
  npm install
  npm run dev
```

### No applications showing
```
Solutions:
  1. Click "Sync Now" first
  2. Check backend is running (port 8080)
  3. Check Gmail is connected
  4. Check database has data:
     psql -U postgres -d apply_flow -c "SELECT COUNT(*) FROM applications;"
```

### Database connection error
```
Check PostgreSQL:
  1. Is it running? (Services on Windows)
  2. Correct credentials in application.properties?
  3. Database "apply_flow" exists?

  psql -U postgres -c "CREATE DATABASE apply_flow;"
```

### API call failing
```
Open DevTools (F12):
  1. Network tab
  2. Look for failed requests
  3. Check status code (500 = backend error, 404 = not found)
  4. See response in Response tab
```

---

## 📊 Database Queries

### See all applications
```sql
SELECT * FROM applications;
```

### Count by status
```sql
SELECT status, COUNT(*) FROM applications GROUP BY status;
```

### High confidence extractions
```sql
SELECT company, role, confidence FROM applications WHERE confidence > 0.85;
```

### Most frequent companies
```sql
SELECT company, COUNT(*) as count FROM applications GROUP BY company ORDER BY count DESC;
```

### Recent applications
```sql
SELECT company, role, created_at FROM applications ORDER BY created_at DESC LIMIT 10;
```

---

## 🔌 API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/applications` | GET | Get all applications |
| `/api/sync` | POST | Fetch emails and sync |
| `/api/user/profile` | GET | Get current user |
| `/api/extract/search?q=...` | GET | Test extraction |

### Example Calls
```bash
# Get all applications
curl http://localhost:8080/api/applications

# Trigger sync
curl -X POST http://localhost:8080/api/sync

# Get user profile
curl http://localhost:8080/api/user/profile
```

---

## 📱 UI Elements

### Navigation (Top Right)
- **Export CSV** - Download data
- **Logout** - Sign out
- **Sync Now** - Fetch emails

### Kanban Board (Main)
- 5 columns for different statuses
- Badges show count
- Cards are clickable

### Search & Filter (Below Header)
- Text input for search
- Status buttons for filtering
- Real-time results

### Application Card
- Company (bold)
- Role (gray)
- Status badge (colored)
- Confidence % (emerald)
- Date (small text)
- Subject (truncated)

### Modal (Click Card)
- Company & role at top
- Status, confidence, date
- Progress bar for confidence
- Source email info
- Close & Refresh buttons

---

## 📈 Performance Tips

### If dashboard is slow:
1. Check browser DevTools (F12)
2. Performance tab → Timeline
3. Look for bottlenecks
4. Common causes:
   - Database query too slow
   - Large number of applications (100+)
   - Network latency

### If search is laggy:
1. Clear browser cache (Ctrl+Shift+Delete)
2. Hard refresh (Ctrl+F5)
3. Check network speed
4. Close other tabs/applications

### If Sync takes forever:
1. Check Gmail API quota
2. Check Gemini API rate limits
3. Database write speed
4. Network connection

---

## 🔐 Important Files

| File | Purpose |
|------|---------|
| `application.properties` | Database & API config |
| `pom.xml` | Maven dependencies |
| `frontend/package.json` | npm dependencies |
| `frontend/src/App.tsx` | Main dashboard |
| `frontend/src/api.ts` | Backend API calls |
| `.env` | Environment variables (create if needed) |

---

## 🌐 Environment Variables

Create `.env` file in project root:
```
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/apply_flow
SPRING_DATASOURCE_USERNAME=postgres
SPRING_DATASOURCE_PASSWORD=your_password
GOOGLE_OAUTH_CLIENT_ID=your_id
GOOGLE_OAUTH_CLIENT_SECRET=your_secret
GEMINI_API_KEY=your_key
```

Or set in `application.properties`:
```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/apply_flow
spring.datasource.username=postgres
spring.datasource.password=password
```

---

## 📝 Useful Commands

```bash
# Build everything
mvn clean package
npm run build

# Run tests
mvn test

# Format code
mvn clean compile

# Check dependencies
mvn dependency:tree

# View database
psql -U postgres -d apply_flow

# Restart backend
mvn spring-boot:run

# Reinstall frontend deps
cd frontend && rm -r node_modules && npm install
```

---

## 💡 Git Commands

```bash
# Check status
git status

# Stage changes
git add .

# Commit
git commit -m "feature: added CSV export"

# Push to GitHub
git push origin main

# View logs
git log --oneline
```

---

## 🎯 Next Steps

- [ ] Verify everything runs locally
- [ ] Test with 5+ real emails
- [ ] Export CSV and open in Excel
- [ ] Take screenshots for portfolio
- [ ] Deploy to Render/Vercel
- [ ] Share GitHub repo
- [ ] Show recruiters!

---

## 📞 Help Resources

- **Spring Boot**: https://spring.io/
- **React**: https://react.dev
- **Tailwind**: https://tailwindcss.com
- **PostgreSQL**: https://postgresql.org
- **Gmail API**: https://developers.google.com/gmail/api
- **Gemini API**: https://ai.google.dev/

---

## ✨ Success Indicators

✅ Backend starts without errors
✅ Frontend loads in browser
✅ Can login with Google
✅ Sync brings real data
✅ Dashboard shows statistics
✅ Search works instantly
✅ Export creates CSV file
✅ No console errors
✅ Responsive on phone

**If all ✅ = You're production-ready!** 🚀

---

**Last Updated:** November 2024
**Project Status:** PRODUCTION READY ✅
**Next:** Deploy and show recruiters!
