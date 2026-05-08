# Technical Research Report: MTN MoMo API Integration Spike

## 1. Executive Summary
This document summarizes the technical findings and architectural validation for integrating the **MTN MoMo Open API** into our platform. The primary goal was to validate the feasibility of a direct integration for handling collections, disbursements, and real-time transaction reconciliation across African markets.

---

## 2. Core Research Findings

### A. Authentication & Provisioning Lifecycle
The MTN MoMo API uses a multi-layered authentication model that requires stateful management of credentials:
1.  **Subscription Key:** Provided via the Developer Portal (Product-specific).
2.  **API User:** A unique UUIDv4 created per environment/country.
3.  **API Key:** Generated once for a specific API User.
4.  **OAuth2 Token:** A short-lived (3600s) Bearer token used for all transaction requests.

**Finding:** Automated provisioning is critical. Our PoC validates that the system can automatically provision an API User and Key upon first initialization, reducing operational overhead.

### B. The Callback Reliability Problem
MTN MoMo callbacks (Webhooks) have significant limitations:
*   **Single Delivery:** There is no retry mechanism if your server is down.
*   **HTTPS Only:** Production environments require valid SSL certificates and stable domains.
*   **Network Latency:** Callbacks can be delayed or lost due to regional telco network issues.

**Conclusion:** A **Hybrid Reconciliation Model** (Webhooks + Polling) is mandatory for enterprise-grade reliability.

### C. RequestToPay Asynchronicity
The `POST /requesttopay` endpoint returns a `202 Accepted`, NOT a success confirmation. 
*   **Initial Status:** Always `PENDING`.
*   **Outcome:** The final state (`SUCCESSFUL` or `FAILED`) must be retrieved via polling or webhook.
*   **Idempotency:** Using `X-Reference-Id` (UUIDv4) prevents double-billing and handles retry safety.

---

## 3. Technical Implementation (Working PoC)

We have implemented a full-stack PoC in the `/MOMOSPIKE` directory to validate these findings:

### Backend (Express + TypeScript + SQLite)
*   **MomoService:** Centralized logic for provisioning, token management, and payment initiation.
*   **Drizzle ORM:** Used for a hardened transaction ledger and credential storage.
*   **Polling Logic:** Dynamic identification of API versions (`v1_0` vs `v2_0`) to ensure status checks always work regardless of the initial request method.

### Frontend (React + MUI + Tailwind)
*   **Real-time Ledger:** A live dashboard that automatically polls pending transactions and updates the UI state.
*   **MTN Brand Integration:** Customized UI tokens to match official MTN aesthetics.

### Database Schema (The Ledger)
A persistent ledger was validated as the "Source of Truth":
```sql
TABLE transactions (
  id INTEGER PRIMARY KEY,
  reference_id TEXT UNIQUE, -- X-Reference-Id
  phone_number TEXT,
  amount REAL,
  currency TEXT,
  status TEXT, -- PENDING, SUCCESSFUL, FAILED
  api_version TEXT,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

---

## 4. Architecture Recommendation

### **Option 3: Hybrid Provider Abstraction (Recommended)**
We recommend a hybrid model where the platform integrates directly with MTN but uses an abstraction layer for easy expansion to other providers (e.g., Airtel, M-Pesa).

**Key Components:**
1.  **Direct MTN Integration:** Lower fees and better control.
2.  **Webhook Listener:** For near-instant UI updates.
3.  **Background Reconciliation Worker:** A BullMQ/Redis worker to poll any transaction stuck in `PENDING` for more than 60 seconds.

---

## 5. Production Readiness & Risks

### Risks
*   **Subscription Scoping:** Confirmed that "Collection Widget" keys differ from "Collection API" keys—incorrect scoping leads to 401 errors.
*   **Country Variants:** Some regional MTN gateways (e.g., UG vs GH) may have slightly different header requirements or currency restrictions.
*   **Maintenance:** MTN periodically invalidates sandbox credentials; production systems need logic to detect `401 Unauthorized` and trigger re-authentication or alerts.

### Requirements for Go-Live
*   **SSL Certificates:** Standard CAs are required for webhooks.
*   **Static IPs:** Whitelisting your server IP is often required by MTN for production access.
*   **KYC Compliance:** Merchant accounts must be fully verified by MTN before production keys are issued.

---

## 6. Complexity Estimation

| Module | Complexity | Estimated Effort |
| :--- | :--- | :--- |
| **Authentication/Provisioning** | Low | 1-2 Days |
| **Collections (RequestToPay)** | Medium | 3-5 Days |
| **Webhooks & Polling Worker** | High | 5-7 Days |
| **Disbursements (Payouts)** | Medium | 3-5 Days |
| **Admin Reconciliation Dashboard** | Medium | 4-6 Days |

---

## 7. Conclusion
The integration of MTN MoMo is **feasible and validated**. The current PoC demonstrates that we can reliably manage the authentication lifecycle and handle payment requests asynchronously. The next step is to implement a background reconciliation worker to handle the edge cases where callbacks are missed.

**Spike Status: SUCCESSFUL**
