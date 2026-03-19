# Postman Setup for Complete-Register API

## Endpoint Details

**Method:** `POST`  
**URL:** `http://localhost:3000/api/auth/complete-register`  
**Content-Type:** `multipart/form-data`

---

## Step-by-Step Postman Setup

### Step 1: Create New Request
1. Open Postman
2. Click **"New"** → **"HTTP Request"**
3. Set method to **POST**

### Step 2: Enter URL
```
http://localhost:3000/api/auth/complete-register
```

### Step 3: Configure Body
1. Go to **Body** tab
2. Select **form-data** (NOT x-www-form-urlencoded, NOT raw)

### Step 4: Add Parameters

Add the following fields in the **form-data** section:

| Key | Type | Value | Required | Description |
|-----|------|-------|----------|-------------|
| `id` | **Text** | `your-user-uuid-here` | ✅ **Yes** | User ID from complete-registration API response |
| `profile_picture` | **File** | Select image file | ❌ No | Profile picture image file (JPEG, PNG, GIF, WebP) |
| `name` | **Text** | `John Doe` | ❌ No | User's full name |
| `joyer_location` | **Text** | `New York, USA` | ❌ No | User's location |
| `joyer_status` | **Text** | `Celebrity` | ❌ No | Status: Classic, Celebrity, Proficient, Leader, Provider |
| `title` | **Text** | `title-id-123` | ❌ No | Title ID from titles table |

---

## Detailed Field Configuration

### 1. `id` (Required)
- **Type:** Text
- **Value:** UUID string from your user account
- **Example:** `550e8400-e29b-41d4-a716-446655440000`

### 2. `profile_picture` (Optional - File Upload)
- **Type:** **File** (IMPORTANT: Must be File type, not Text!)
- **How to add:**
  1. Click on the field name
  2. Change dropdown from "Text" to **"File"**
  3. Click **"Select Files"**
  4. Choose your image file
- **Supported formats:** JPEG, PNG, GIF, WebP
- **Max size:** 5MB

### 3. `name` (Optional)
- **Type:** Text
- **Value:** User's full name
- **Example:** `John Doe`

### 4. `joyer_location` (Optional)
- **Type:** Text
- **Value:** User's location
- **Example:** `New York, USA`

### 5. `joyer_status` (Optional)
- **Type:** Text
- **Value:** One of the following:
  - `Classic`
  - `Celebrity`
  - `Proficient`
  - `Leader`
  - `Provider`
- **Example:** `Celebrity`

### 6. `title` (Optional)
- **Type:** Text
- **Value:** Title ID (simple string ID, not UUID)
- **Example:** `title-123` or `123`

---

## Visual Guide

### Postman Body Tab Setup:

```
┌─────────────────────────────────────────────────┐
│ Body                                             │
├─────────────────────────────────────────────────┤
│ ○ none  ○ form-data  ● x-www-form-urlencoded   │
│   ○ raw  ○ binary  ○ GraphQL                    │
├─────────────────────────────────────────────────┤
│ KEY              │ TYPE │ VALUE                │
├──────────────────┼──────┼───────────────────────┤
│ id               │ Text │ user-uuid-here        │
│ profile_picture  │ File │ [Select Files] 📁     │
│ name             │ Text │ John Doe              │
│ joyer_location   │ Text │ New York, USA         │
│ joyer_status     │ Text │ Celebrity             │
│ title            │ Text │ title-123             │
└─────────────────────────────────────────────────┘
```

---

## Example Request (With File Upload)

### Fields:
```
id: 550e8400-e29b-41d4-a716-446655440000
profile_picture: [FILE] my-photo.jpg
name: John Doe
joyer_location: New York, USA
joyer_status: Celebrity
title: title-123
```

---

## Example Request (Without File Upload - Using URL)

If you want to use an image URL instead of uploading a file:

1. Change **Body** tab to **raw**
2. Select **JSON** from dropdown
3. Enter:

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "profile_picture": "https://example.com/image.jpg",
  "name": "John Doe",
  "joyer_location": "New York, USA",
  "joyer_status": "Celebrity",
  "title": "title-123"
}
```

---

## Complete Postman Collection JSON

Save this as a Postman collection:

```json
{
  "info": {
    "name": "Complete Register API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Complete Register (With File Upload)",
      "request": {
        "method": "POST",
        "header": [],
        "body": {
          "mode": "formdata",
          "formdata": [
            {
              "key": "id",
              "value": "your-user-uuid-here",
              "type": "text"
            },
            {
              "key": "profile_picture",
              "type": "file",
              "src": []
            },
            {
              "key": "name",
              "value": "John Doe",
              "type": "text"
            },
            {
              "key": "joyer_location",
              "value": "New York, USA",
              "type": "text"
            },
            {
              "key": "joyer_status",
              "value": "Celebrity",
              "type": "text"
            },
            {
              "key": "title",
              "value": "title-123",
              "type": "text"
            }
          ]
        },
        "url": {
          "raw": "http://localhost:3000/api/auth/complete-register",
          "protocol": "http",
          "host": ["localhost"],
          "port": "3000",
          "path": ["api", "auth", "complete-register"]
        }
      }
    },
    {
      "name": "Complete Register (With URL)",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"id\": \"your-user-uuid-here\",\n  \"profile_picture\": \"https://example.com/image.jpg\",\n  \"name\": \"John Doe\",\n  \"joyer_location\": \"New York, USA\",\n  \"joyer_status\": \"Celebrity\",\n  \"title\": \"title-123\"\n}"
        },
        "url": {
          "raw": "http://localhost:3000/api/auth/complete-register",
          "protocol": "http",
          "host": ["localhost"],
          "port": "3000",
          "path": ["api", "auth", "complete-register"]
        }
      }
    }
  ]
}
```

**To import:**
1. Click **Import** in Postman
2. Paste the JSON above
3. Click **Import**

---

## Common Mistakes to Avoid

### ❌ Wrong: profile_picture as Text
```
profile_picture: Text → https://example.com/image.jpg
```
This won't upload the file, it will just send the URL as text.

### ✅ Correct: profile_picture as File
```
profile_picture: File → [Select Files] my-photo.jpg
```
This will actually upload the file.

---

### ❌ Wrong: Using x-www-form-urlencoded
- File uploads won't work with `x-www-form-urlencoded`
- Must use `form-data`

### ✅ Correct: Using form-data
- Use `form-data` for file uploads
- Use `raw` JSON if sending URL instead of file

---

## Expected Response

### Success Response (200 OK):
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "johndoe",
    "email": "john@example.com",
    "mobile": null,
    "country_code": null,
    "first_name": "John",
    "last_name": "Doe",
    "profile_picture": "https://your-supabase-url.com/storage/v1/object/public/profiles/user-uuid-abc123.jpg",
    "joyer_location": "New York, USA",
    "joyer_status": "Celebrity",
    "title_id": "title-123",
    "role": "user",
    "stats": {
      "followers": 0,
      "following": 0
    }
  }
}
```

### Error Response (400 Bad Request):
```json
{
  "statusCode": 400,
  "message": "User not found"
}
```

---

## Quick Test Checklist

- [ ] Method is **POST**
- [ ] URL is correct: `http://localhost:3000/api/auth/complete-register`
- [ ] Body tab is set to **form-data**
- [ ] `id` field is filled with valid UUID
- [ ] `profile_picture` type is set to **File** (not Text)
- [ ] Image file is selected (if uploading)
- [ ] File size is under 5MB
- [ ] File format is JPEG, PNG, GIF, or WebP
- [ ] `joyer_status` is one of: Classic, Celebrity, Proficient, Leader, Provider

---

## Screenshots Reference

### Body Tab (form-data):
```
┌─────────────────────────────────────────────┐
│ Body                                         │
│ ○ form-data  ○ x-www-form-urlencoded        │
│                                              │
│ KEY              TYPE    VALUE              │
│ ─────────────────────────────────────────── │
│ id               Text    [user-uuid]        │
│ profile_picture  File ▼  [Select Files]     │
│ name             Text    [John Doe]         │
│ joyer_location   Text    [New York, USA]    │
│ joyer_status     Text    [Celebrity]        │
│ title            Text    [title-123]        │
└─────────────────────────────────────────────┘
```

### File Selection:
When you click "Select Files" for `profile_picture`, a file picker will open. Select your image file.

---

## Tips

1. **Save as Collection:** Save this request in a Postman collection for easy reuse
2. **Environment Variables:** Use Postman environments for different URLs (dev, staging, prod)
3. **Tests Tab:** Add tests to verify the response
4. **Pre-request Script:** You can add scripts to generate test data

---

## Environment Variables (Optional)

Create a Postman environment with:
- `base_url`: `http://localhost:3000`
- `user_id`: `your-user-uuid-here`

Then use in URL: `{{base_url}}/api/auth/complete-register`

