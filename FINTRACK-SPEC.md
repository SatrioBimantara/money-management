# FINTRACK — FINAL DEVELOPMENT SPECIFICATION

Version: 1.1
Status: Approved Configuration
Target: Android APK

## 1. PROJECT OVERVIEW

Build Fintrack, a premium personal finance mobile application shared by two users: Bim and Via.

The application must provide individual transaction ownership with shared financial visibility.

The expected result is a complete, functional, tested Android application.

This is not a prototype or a static UI demonstration.

## 2. APPROVED TECHNOLOGY STACK

Mobile:

- React Native
- Expo
- Expo Router
- TypeScript

Backend and Database:

- Supabase Auth
- Supabase PostgreSQL
- Supabase Row Level Security (RLS)
- Supabase Edge Functions only when privileged server-side operations are needed

Build:

- EAS Build
- Android APK

Do not introduce Google Sheets as the primary database.
Do not add an unnecessary Next.js backend.
Do not introduce AI features.

## 3. DESIGN REQUIREMENTS

Follow the supplied Fintrack design references.

Design direction:

- Luxury Editorial
- Light Mode
- Dark Mode
- Premium typography
- Minimal and elegant interface
- Consistent spacing and reusable components
- Responsive Android layouts

Use:

- Playfair Display for editorial headings.
- Inter for interface text and financial figures.

Do not replace the supplied visual direction without a technical reason.

## 4. AUTHENTICATION AND INVITATION

Registration must be invitation-only.

Required workflow:

1. Bim registers an account.
2. Bim creates a Shared Space.
3. Bim invites Via through her email address.
4. Via receives a secure invitation.
5. Via registers or logs in.
6. Via accepts the invitation.
7. Both users become members of the same Shared Space.

Requirements:

- No unrestricted public registration.
- Invitations must expire.
- Invitations must be single-use.
- Validate invitation tokens securely.
- Prevent unauthorized users from joining a Shared Space.
- Never expose privileged Supabase credentials to the mobile application.

Implement invitation acceptance through a secure server-side mechanism, such as a Supabase Edge Function.

## 5. DATABASE SCHEMA

Create migrations for the following tables:

### profiles

- id (references auth.users)
- display_name
- created_at
- updated_at

### shared_spaces

- id
- name
- created_by
- created_at

### shared_members

- id
- space_id
- user_id
- role
- joined_at

### invitations

- id
- space_id
- invited_email
- invited_by
- token_hash
- expires_at
- accepted_at
- created_at

### transactions

- id
- space_id
- user_id
- description
- amount
- type
- category_id
- date
- notes
- created_at
- updated_at

### categories

- id
- space_id
- name
- type
- created_at

Use UUID identifiers where appropriate.

Use numeric database types for monetary values.
Amounts must be positive.
Transaction type must be either income or expense.
Store currency as Indonesian Rupiah (IDR) in the initial release.

Add appropriate foreign keys, indexes, constraints, and timestamps.

## 6. AUTHORIZATION AND SECURITY

This is a critical requirement.

Both users may read all transactions belonging to their Shared Space.

Each user may:

- Create transactions for themselves.
- Edit their own transactions.
- Delete their own transactions.

Each user may NOT:

- Edit another member's transactions.
- Delete another member's transactions.
- Access a Shared Space they do not belong to.
- Change transaction ownership through client-side requests.

Implement these rules with PostgreSQL Row Level Security.

Verify membership and ownership inside database policies.

Never rely solely on UI restrictions.

Do not expose service_role keys or other privileged secrets in the client.

## 7. APPLICATION FEATURES

### Overview

- Combined financial summary.
- Bim's income and expenses.
- Via's income and expenses.
- Combined balance.
- Recent transactions.
- Monthly overview.

### Transactions

- View all shared transactions.
- Display transaction owner.
- Search transactions.
- Filter by date, category, owner, and type.
- Add, edit, and delete own transactions only.

### Add Transaction

Fields:

- Income or Expense.
- Description.
- Amount.
- Category.
- Date.
- Optional notes.

### Reports

- Individual reports.
- Combined reports.
- Income and expense charts.
- Category breakdown.
- Weekly, monthly, and yearly filters.

### Settings

- User profile.
- Shared Space information.
- Theme settings.
- Account settings.
- Logout.

## 8. FINANCIAL CALCULATIONS

Implement calculations consistently:

Income = Sum of income transactions.

Expenses = Sum of expense transactions.

Net Balance = Total Income - Total Expenses.

Individual summaries must use the relevant user's transactions.

Combined summaries must use transactions from the active Shared Space.

Do not double-count transactions.

Use consistent date and timezone handling.

## 9. UI STATES AND ERROR HANDLING

Implement:

- Loading states.
- Empty states.
- Error states.
- Form validation.
- Network error handling.
- Confirmation before deletion.
- Success feedback.
- Authentication expiration handling.

All visible controls must have functional behavior.

No decorative buttons that do nothing.

## 10. PROJECT QUALITY

Requirements:

- Strict TypeScript.
- Reusable UI components.
- Maintainable folder structure.
- Separate data access from presentation.
- Proper error handling.
- No hardcoded secrets.
- Environment variables for configuration.
- `.env.example` included.
- `.gitignore` configured correctly.

Do not use fake financial data in production workflows.

Seed data may be used for development and must be clearly separated from production.

## 11. TESTING REQUIREMENTS

Test the following:

Authentication:

- Registration.
- Login.
- Logout.
- Session persistence.
- Invitation acceptance.

Access control:

- Bim can read Via's transactions.
- Via can read Bim's transactions.
- Bim cannot modify Via's transactions.
- Via cannot modify Bim's transactions.
- Non-members cannot access Shared Space data.

Transactions:

- Create.
- Edit.
- Delete.
- Validation.
- Data persistence.

UI:

- Light Mode.
- Dark Mode.
- Navigation.
- Responsive layout.

Financial logic:

- Individual calculations.
- Combined calculations.
- Monthly filtering.
- No duplicate counting.

Run available automated tests and report actual results.

## 12. ANDROID BUILD

Prepare a production Android APK using EAS Build.

Requirements:

- Configure app identifier.
- Configure application name and icon.
- Configure Android permissions minimally.
- Verify production environment variables.
- Build APK.
- Test installation and core functionality.

Do not claim an APK is ready unless the build actually succeeds.

## 13. GITHUB DELIVERY

Prepare a clean Git repository.

Include:

- Source code.
- README.md.
- Database migrations.
- RLS policies.
- `.env.example`.
- Installation guide.
- Testing guide.
- APK build guide.

Never commit:

- `.env` files containing secrets.
- Supabase service role keys.
- Private credentials.
- Real personal financial information.

Do not push to a remote GitHub repository until the user has approved the destination and push operation.

## 14. DEVELOPMENT WORKFLOW

Before coding:

1. Inspect all supplied design images.
2. Read all supplied Markdown specifications.
3. Inspect existing repository files.
4. Identify missing configuration.
5. Produce an implementation checklist.

During development:

1. Build the project foundation.
2. Implement design system.
3. Implement authentication.
4. Implement invitation workflow.
5. Implement database and security policies.
6. Implement transaction workflows.
7. Implement overview and reports.
8. Implement settings.
9. Test and fix issues.
10. Prepare Android APK.

Do not stop after generating a plan.

Continue implementing until the deliverables are completed or a genuine external dependency blocks progress.

## 15. FINAL DELIVERY REPORT

At completion, report:

- Features implemented.
- Database migrations created.
- Security policies implemented.
- Tests executed and results.
- Known limitations.
- GitHub repository status.
- APK build status.
- Installation instructions.

Never claim an incomplete feature is finished.

Prioritize correctness, security, and a working application over speed.
