# KaamSetu Prayagraj — Admin Panel

Operations panel: Dashboard, Verification queue, Worker/Customer directory,
Jobs & Bookings, Disputes, Payments & Commission, Categories/Areas/Notifications/Analytics.
Design: Indigo `#2B2A6B/#4F46C8` + Amber `#F5A623` (approved theme).

## Chalana
```bash
npm install
npm start
```
Browser: **http://localhost:5174** — Login: **admin@kaamsetu.in / admin123**
Windows par `setup.bat` double-click karo ("Windows protected your PC" aaye to More info → Run anyway).

## Backend connection
- Backend (`../backend`, port 4100) chal raha ho to **live data** + green "Connected" pill.
- Backend band ho to **demo data** + peela banner "Demo data — backend connect nahi hai".
  Demo mode mein bhi Approve/Reject, Resolve, Suspend, category edit, area toggle,
  announcement, CSV export — sab local state mein kaam karte hain.

## Setup choice
Vite+React ki jagah **Express static + vanilla JS** rakha hai: koi build step nahi,
install halka hai, aur har computer par pakka chalta hai. Poori jaankari `../backend/README.md` mein hai.
