# Gym Management System — Backend Documentation

## Member Account & Membership Behavior Matrix

| Status | Login Allowed? | Member Dashboard & Notification Pop-up | Gym Feature Access (Classes, etc.) | Auto-Inactivation & Reactivation |
| :--- | :--- | :--- | :--- | :--- |
| **Active** | ✅ Yes | Full normal view. | Full access to book classes & submit feedback. | N/A |
| **Expired** | ✅ Yes *(during 3-day grace period)* | **Automatic Pop-Up Modal** pops up on login: *"⚠️ Membership Expired – Renewal Required"* with countdown & **Pay Now to Renew** button. | Access available during grace period to allow self-service renewal. | If not renewed within 3 days after expiry date, account automatically changes to `Inactive`. |
| **Inactive** | ❌ No | Login blocked with message: *"Your account is inactive because your membership was not renewed within 3 days. Only an Admin can reactivate your account."* | Blocked. | **Only an Admin** can reactivate the account in the Admin panel. |
| **Frozen (Paused)** | ✅ Yes | Displays prominent **"Membership Frozen (Paused)"** notice banner on top. | **Restricted Access**: Cannot view schedule or book group classes (*"Class Scheduling Paused while Account is Frozen"*). | N/A |
| **Cancelled** | ❌ No | Login blocked with message: *"Your membership account has been cancelled. Please contact gym administration."* | Blocked. | N/A |

---

## Technical Overview

### 1. Account Status Enforcement
- **Authentication Controller (`controllers/authController.js`)**: Verifies member account status during `loginuser`. Rejects logins for `inactive` or `cancelled` accounts with HTTP 403.
- **JWT Protection Middleware (`middlewares/authMiddleware.js`)**: Evaluates token authenticity and account status on every protected request. Auto-inactivates accounts whose 3-day grace period has passed.

### 2. Auto-Inactivation & Grace Period Rule
- If a member's `expiryDate` passes, a **3-day grace period** allows them to log in, view the renewal pop-up, and renew their plan.
- If the membership is not renewed within 3 days post-expiry date (`currentDate > expiryDate + 3 days`), the system automatically sets `member.status = 'inactive'`.
- Once `inactive`, member self-renewal is blocked and only an **Admin** can reactivate the account.

### 3. Frozen Account Rule
- Members with `status: 'frozen'` can log in, but group class schedule viewing and booking endpoints return `403 Forbidden` (`"Your membership is Frozen (Paused). You cannot book classes."`).
