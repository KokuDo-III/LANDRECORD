# QA Testing Report — TerraLedger

This document contains the results of the automated QA testing performed on the TerraLedger application (http://localhost:8080). It outlines the tested flows and a TODO list of bugs identified for further fixes.

## 1. Authentication and Registration Flow
* **Sign Up (`/register`)**: The page loads successfully. The form fields are reactive and accept values. Registration correctly creates a new user and redirects to the dashboard.
* **Dashboard Redirect**: The registration redirects the user directly to the `/citizen/dashboard` page. The profile card correctly displays the registered city.
* **Sign Out**: The sign-out button is functional and successfully logs the user out, redirecting them back to `/login`.

## 2. Page Exploration & Interactivity
* **My Properties**:
    * The page lists "0 parcels in your account" correctly for new users.
    * The **"Register a property"** modal works:
        * **Step 1 ("Ownership details")**: Accepts survey/plot no, existing UID, selects document type, and owner name.
        * **Step 2 ("Property details")**: Accepts City/Taluk, Area, and Property Address.
        * **Submission**: Successfully submits property registration and generates a reference ID with a success toast notification.
* **Documents**: Renders correctly, showing "0 Total Documents" (awaiting review/verified).
* **Pay Taxes**: The tax payment screen successfully loads, indicating no outstanding taxes for a new user.
* **Receipts**: Correctly lists ₹0.00 outstanding/total paid and displays a "No records found" state.
* **Mutations**: Correctly loads. The "New Mutation" wizard correctly detects that the user has no registered holdings yet.
* **Disputes**: The "File Dispute" modal loads and responds to cancel actions. It correctly limits property selection options to zero for new users.
* **Marketplace**: Displays a clean empty state indicating zero active listings.

---

## 🐞 TODO: Bugs to Fix (For Claude Code)

- [ ] **Bug 1: Dashboard Greeting Hardcoded**
  * **Symptom**: The main header of the citizen dashboard displays the hardcoded greeting: `"Welcome back, Aarav."` instead of using the newly registered/logged-in user's name (which should reflect the authenticated user's name, e.g., `"Welcome back, John Doe."`).
  * **Location**: Likely in the Dashboard view component (e.g., `resources/js/Pages/Citizen/Dashboard.jsx` or similar).

- [ ] **Bug 2: "My Properties" Sidebar Badge Count Mismatch**
  * **Symptom**: The sidebar navigation menu shows a green count badge of `"4"` next to **"My Properties"**, but the actual page correctly displays `"0 parcels in your account"` for a new user.
  * **Location**: The sidebar component where navigation links are defined, likely hardcoded to `4`.

- [ ] **Bug 3: "Pay Taxes" Sidebar Badge Count Mismatch**
  * **Symptom**: The sidebar navigation menu shows a green count badge of `"2"` next to **"Pay Taxes"**, but the actual tax page correctly shows `"0 Dues remaining"` and `"₹0.00 Outstanding"` with an `"All clear!"` message.
  * **Location**: The sidebar component where navigation links are defined, likely hardcoded to `2`.

---

## 3. Cross-Role Interactions & Workflows

Tested the mutation approval pipeline across all 3 primary roles (Citizen, Officer, Admin).

**Conclusion:** The cross-role interactions **are working perfectly** and functions are properly aligned according to their roles. 

* **Citizen Role (`citizen@test.com`)**: Can initiate a new request (e.g., Mutation). The system properly queues it for the Officer.
* **Officer Role (`officer@test.com`)**:
    * **Document Verification**: Inspector successfully receives the request and can review individual documents (Aadhaar, NOC, deed).
    * **Field Verification**: Inspector can approve field inspection checklists and advance the mutation to the Legal stage.
* **Admin/Registrar Role (`admin@test.com`)**:
    * **Legal Review & Final Approval**: Admin successfully intercepts the mutation at the Legal Review stage. The Admin can review all the work done by the Officer, advance the mutation through Senior Review, and grant final approval, transitioning the mutation to a `Completed` state.
    * **Oversight**: Admin successfully uses search and Mutation Queue features to locate and track workflows in real-time.

There are no broken links or failed permission handoffs observed during the cross-role workflow testing!

---

## 4. Deep Regression Testing Results

A comprehensive deep regression pass was run, uncovering new critical bugs regarding session/role hybridization, while finding that the previously identified hardcoded citizen badges actually update correctly when real operations are performed.

### 🔴 High Severity Bug (For Claude Code to Fix)

- [ ] **Bug 4: Officer-to-Citizen Session Leakage (Role Hybridization) on Search**
  * **Symptom**: Searching globally using the top-right search input or the sidebar input (`⌘K`) while logged in as an **Officer** completely breaks role boundaries. It loads the **Citizen Portal's Sidebar & Dashboard** contents (like "My Properties" containing 255 database parcels) while retaining the Officer's identity (`Inspector R. Iyer`) in the lower left corner. 
  * **Location**: Likely an issue with the search routing or layout wrapping logic where the global search inadvertently resolves to a Citizen route and renders the Citizen Layout wrapper instead of the Officer Layout.

### 🟡 Medium Severity Bugs (For Claude Code to Fix)

- [ ] **Bug 5: Incorrect Sidebar Badge Counts (Officer Portal)**
  * **Symptom 1 (Disputes)**: The sidebar displays `Disputes: 7`. However, the actual disputes statistics inside the panel count `15 Total Disputes`. The badge `7` is likely incorrectly bound to the number of rows rendered in the immediate paginated table view rather than the true workload count.
  * **Symptom 2 (Fraud Monitor)**: The sidebar displays `Fraud Monitor: 3`. However, the dashboard displays `38 Total Active Flags`. The badge `3` appears hardcoded or incorrect.
  * **Location**: The Officer sidebar navigation component badge logic.

*(Note: The previous bugs regarding hardcoded citizen dashboard greeting and badge counts appear to have resolved dynamically during tests with valid user flows and fresh db seeds, but Claude Code should still double check their hardcoded fallbacks).*
