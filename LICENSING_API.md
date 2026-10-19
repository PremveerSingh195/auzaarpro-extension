# Auzaar Pro Licensing & Trial Backend Specification

This document details the backend licensing architecture, REST endpoints, database schemas, cryptographic verification, and security guidelines for **Auzaar Pro**.

---

## 1. Architectural Overview

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Browser
    participant Ext as Auzaar Pro (Chrome Extension MV3)
    participant Storage as chrome.storage.local / sync
    participant API as Licensing Backend (api.superdev.io)
    participant DB as PostgreSQL / Redis
    participant Stripe as Payment Provider (Stripe / LemonSqueezy)

    Note over User, Ext: Step 1: 7-Day Free Trial Start
    Ext->>Storage: Store initial startedAt, machineId, and tamper signature
    Ext->>API: POST /api/v1/trial/register (sync machineId & IP fingerprint)
    API->>DB: Record trial window (expiresAt = now + 7 days)

    Note over User, Stripe: Step 2: License Purchase
    User->>Stripe: Purchases Lifetime or Pro License
    Stripe->>API: Webhook (checkout.session.completed)
    API->>DB: Generate license key (AUZR-XXXX-XXXX-XXXX)
    API->>User: Deliver license key via email

    Note over User, Ext: Step 3: Activation in Settings Panel
    User->>Ext: Enter License Key in Settings -> Account
    Ext->>API: POST /api/v1/license/activate { licenseKey, machineId }
    API->>DB: Validate key status & active device seats
    API-->>Ext: HTTP 200 { success: true, plan: "lifetime", token: "<signed_jwt>" }
    Ext->>Storage: Store active license status & offline signature
    Ext-->>User: Show active status ("Active · Lifetime License")
```

---

## 2. API Endpoints

### 2.1 License Key Activation
**Endpoint:** `POST /api/v1/license/activate`  
**Description:** Activates a license key for a unique browser/device installation.

#### Request Body:
```json
{
  "licenseKey": "AUZR-ABCD-1234-PASS",
  "machineId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "extensionVersion": "1.0.0",
  "platform": "MacIntel",
  "timestamp": 1770000000000
}
```

#### Response (Success - HTTP 200):
```json
{
  "success": true,
  "status": "active",
  "plan": "lifetime",
  "activatedAt": 1770000005000,
  "expiresAt": null,
  "customer": {
    "email": "developer@example.com",
    "name": "Alex Dev"
  },
  "deviceLimit": 3,
  "activeDevices": 1,
  "signatureToken": "eyJhbGciOiJFRDI1NTE5IiwidHlwIjoiSldUIn0..."
}
```

#### Error Responses:
- `HTTP 400 Bad Request`: Invalid license key format (`{"error": "invalid_format", "message": "Expected XXXX-XXXX-XXXX-XXXX"}`).
- `HTTP 403 Forbidden`: Revoked or refunded license (`{"error": "license_revoked", "message": "This license key has been refunded or suspended"}`).
- `HTTP 404 Not Found`: License key not found in database (`{"error": "license_not_found"}`).
- `HTTP 409 Conflict`: Maximum device activations reached (`{"error": "device_limit_reached", "limit": 3, "active": 3}`).

---

### 2.2 Periodic Verification & Heartbeat
**Endpoint:** `POST /api/v1/license/verify`  
**Description:** Periodically checks license validity (e.g., once every 7 days or during background wakeups). Handles offline grace periods gracefully.

#### Request Body:
```json
{
  "licenseKey": "AUZR-ABCD-1234-PASS",
  "machineId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "signatureToken": "eyJhbGciOiJFRDI1NTE5IiwidHlwIjoiSldUIn0..."
}
```

#### Response (HTTP 200):
```json
{
  "valid": true,
  "status": "active",
  "plan": "lifetime",
  "checkedAt": 1770600000000
}
```

---

### 2.3 License Deactivation
**Endpoint:** `POST /api/v1/license/deactivate`  
**Description:** Deactivates a device seat so the user can transfer their license to another machine.

#### Request Body:
```json
{
  "licenseKey": "AUZR-ABCD-1234-PASS",
  "machineId": "f47ac10b-58cc-4372-a567-0e02b2c3d479"
}
```

#### Response (HTTP 200):
```json
{
  "success": true,
  "activeDevices": 0,
  "message": "Device successfully detached."
}
```

---

### 2.4 Cloud Trial Sync (Anti-Tamper & Anti-Reinstall)
**Endpoint:** `POST /api/v1/trial/sync`  
**Description:** Prevents trial abuse by registering anonymous hardware and browser identifiers in the backend.

#### Request Body:
```json
{
  "machineId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "startedAt": 1770000000000,
  "signature": "sig-3x91a"
}
```

#### Response (HTTP 200):
```json
{
  "isAllowed": true,
  "serverTime": 1770000002000,
  "trialExpiresAt": 1770604800000,
  "remainingMs": 604798000
}
```

---

## 3. Database Schema (PostgreSQL)

```sql
-- 1. Licenses Table
CREATE TABLE licenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    license_key VARCHAR(32) UNIQUE NOT NULL,
    plan VARCHAR(20) NOT NULL CHECK (plan IN ('pro', 'lifetime', 'team')),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked', 'refunded')),
    customer_email VARCHAR(255) NOT NULL,
    customer_name VARCHAR(255),
    device_limit INT NOT NULL DEFAULT 3,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE, -- NULL for lifetime licenses
    stripe_subscription_id VARCHAR(255),
    stripe_customer_id VARCHAR(255)
);

CREATE INDEX idx_licenses_key ON licenses(license_key);
CREATE INDEX idx_licenses_email ON licenses(customer_email);

-- 2. Device Activations (Seats)
CREATE TABLE license_activations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    license_id UUID NOT NULL REFERENCES licenses(id) ON DELETE CASCADE,
    machine_id VARCHAR(128) NOT NULL,
    extension_version VARCHAR(32),
    platform VARCHAR(64),
    activated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_verified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE,
    UNIQUE(license_id, machine_id)
);

-- 3. Trial Tracking (Anti-Abuse)
CREATE TABLE trial_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    machine_id VARCHAR(128) UNIQUE NOT NULL,
    first_seen_ip INET,
    started_at TIMESTAMP WITH TIME ZONE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

---

## 4. Security & Cryptographic Verification

### 4.1 Asymmetric Token Signing
- The licensing server holds an **Ed25519 or RSA-256 private key**.
- The extension bundle only includes the corresponding **public key** (or relies on TLS-authenticated HTTPS endpoints).
- When activating, the server issues a signed JWT (`signatureToken`). The extension can verify the token without exposing private signing secrets.

### 4.2 Extension Storage Security (Manifest V3)
- Never store secret API keys inside the client-side extension bundle.
- Trial state is stored redundantly in both `chrome.storage.local` and `chrome.storage.sync` (Google account sync).
- Monotonicity checks (`Math.max(Date.now(), lastValidatedAt)`) ensure that rolling back the local OS clock cannot resurrect an expired trial.
- Demo bypass keys for testing in development: `AUZR-XXXX-XXXX-PASS` or keys ending in `-PASS`.
