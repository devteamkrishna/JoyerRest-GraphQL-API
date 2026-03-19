# How to Upload Image in Complete-Register API

## Endpoint
`POST /api/auth/complete-register`

## Request Format
**Content-Type:** `multipart/form-data`

---

## Method 1: Using cURL (Command Line)

### Basic Upload
```bash
curl -X POST http://localhost:3000/api/auth/complete-register \
  -F "id=your-user-uuid-here" \
  -F "profile_picture=@/path/to/your/image.jpg" \
  -F "name=John Doe" \
  -F "joyer_location=New York, USA" \
  -F "joyer_status=Celebrity" \
  -F "title=title-id-123"
```

### Example with Real File
```bash
curl -X POST http://localhost:3000/api/auth/complete-register \
  -F "id=550e8400-e29b-41d4-a716-446655440000" \
  -F "profile_picture=@./my-photo.jpg" \
  -F "name=John Doe" \
  -F "joyer_location=New York, USA" \
  -F "joyer_status=Celebrity"
```

**Note:** The `@` symbol tells cURL to read the file from the specified path.

---

## Method 2: Using Postman

1. **Set Method:** POST
2. **URL:** `http://localhost:3000/api/auth/complete-register`
3. **Body Tab:** Select `form-data`
4. **Add Fields:**
   - `id` (Text) - Enter your user UUID
   - `profile_picture` (File) - Click and select your image file
   - `name` (Text) - Enter name (optional)
   - `joyer_location` (Text) - Enter location (optional)
   - `joyer_status` (Text) - Enter status (optional)
   - `title` (Text) - Enter title ID (optional)
5. **Send Request**

**Important:** Make sure `profile_picture` field type is set to **File**, not Text!

---

## Method 3: Using JavaScript (Fetch API)

### With File Input
```javascript
// HTML
<input type="file" id="profilePicture" accept="image/*" />
<button onclick="uploadProfile()">Upload</button>

// JavaScript
async function uploadProfile() {
  const fileInput = document.getElementById('profilePicture');
  const file = fileInput.files[0];
  
  if (!file) {
    alert('Please select a file');
    return;
  }

  const formData = new FormData();
  formData.append('id', 'your-user-uuid-here');
  formData.append('profile_picture', file);
  formData.append('name', 'John Doe');
  formData.append('joyer_location', 'New York, USA');
  formData.append('joyer_status', 'Celebrity');
  formData.append('title', 'title-id-123');

  try {
    const response = await fetch('http://localhost:3000/api/auth/complete-register', {
      method: 'POST',
      body: formData,
      // Don't set Content-Type header - browser will set it automatically with boundary
    });

    const result = await response.json();
    console.log('Success:', result);
  } catch (error) {
    console.error('Error:', error);
  }
}
```

### With File from URL (Blob)
```javascript
async function uploadProfileFromUrl(imageUrl) {
  // Fetch image from URL
  const response = await fetch(imageUrl);
  const blob = await response.blob();
  
  // Create file from blob
  const file = new File([blob], 'profile.jpg', { type: blob.type });

  const formData = new FormData();
  formData.append('id', 'your-user-uuid-here');
  formData.append('profile_picture', file);
  formData.append('name', 'John Doe');

  const uploadResponse = await fetch('http://localhost:3000/api/auth/complete-register', {
    method: 'POST',
    body: formData,
  });

  return await uploadResponse.json();
}
```

---

## Method 4: Using Axios (JavaScript)

```javascript
import axios from 'axios';

const formData = new FormData();
formData.append('id', 'your-user-uuid-here');
formData.append('profile_picture', file); // File object from input
formData.append('name', 'John Doe');
formData.append('joyer_location', 'New York, USA');
formData.append('joyer_status', 'Celebrity');
formData.append('title', 'title-id-123');

axios.post('http://localhost:3000/api/auth/complete-register', formData, {
  headers: {
    'Content-Type': 'multipart/form-data',
  },
})
.then(response => {
  console.log('Success:', response.data);
})
.catch(error => {
  console.error('Error:', error);
});
```

---

## Method 5: Using React Native / Mobile

### React Native with FormData
```javascript
import { launchImageLibrary } from 'react-native-image-picker';

const uploadProfile = async () => {
  // Pick image
  launchImageLibrary({ mediaType: 'photo' }, async (response) => {
    if (response.didCancel || response.error) {
      return;
    }

    const formData = new FormData();
    formData.append('id', 'your-user-uuid-here');
    formData.append('profile_picture', {
      uri: response.assets[0].uri,
      type: response.assets[0].type,
      name: response.assets[0].fileName || 'profile.jpg',
    });
    formData.append('name', 'John Doe');
    formData.append('joyer_location', 'New York, USA');
    formData.append('joyer_status', 'Celebrity');

    try {
      const result = await fetch('http://localhost:3000/api/auth/complete-register', {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const data = await result.json();
      console.log('Success:', data);
    } catch (error) {
      console.error('Error:', error);
    }
  });
};
```

---

## Method 6: Using Python (requests)

```python
import requests

url = 'http://localhost:3000/api/auth/complete-register'

# Prepare form data
data = {
    'id': 'your-user-uuid-here',
    'name': 'John Doe',
    'joyer_location': 'New York, USA',
    'joyer_status': 'Celebrity',
    'title': 'title-id-123'
}

# Prepare file
files = {
    'profile_picture': ('profile.jpg', open('/path/to/image.jpg', 'rb'), 'image/jpeg')
}

response = requests.post(url, data=data, files=files)
print(response.json())
```

---

## Method 7: Using URL Instead of File Upload

If you already have an image URL, you can send it as JSON:

```bash
curl -X POST http://localhost:3000/api/auth/complete-register \
  -H "Content-Type: application/json" \
  -d '{
    "id": "your-user-uuid-here",
    "profile_picture": "https://example.com/image.jpg",
    "name": "John Doe",
    "joyer_location": "New York, USA",
    "joyer_status": "Celebrity",
    "title": "title-id-123"
  }'
```

---

## File Requirements

### Supported Formats
- JPEG / JPG
- PNG
- GIF
- WebP

### Size Limit
- Maximum: **5MB**

### Validation
- ✅ File type is checked
- ✅ File size is validated
- ✅ Unique filename generated: `{userId}-{uuid}.{ext}`

---

## Response Format

### Success Response
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "user": {
    "id": "user-uuid",
    "username": "johndoe",
    "email": "john@example.com",
    "profile_picture": "https://your-supabase-url.com/storage/v1/object/public/profiles/user-uuid-abc123.jpg",
    "first_name": "John",
    "last_name": "Doe",
    "joyer_location": "New York, USA",
    "joyer_status": "Celebrity",
    "title_id": "title-id-123",
    "stats": {
      "followers": 0,
      "following": 0
    }
  }
}
```

### Error Responses

**Invalid File Type:**
```json
{
  "statusCode": 400,
  "message": "Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed."
}
```

**File Too Large:**
```json
{
  "statusCode": 400,
  "message": "File size exceeds 5MB limit"
}
```

**No File Provided:**
```json
{
  "statusCode": 400,
  "message": "No file provided"
}
```

---

## Storage Options

### 1. Supabase Storage (Primary)
- Files are uploaded to Supabase Storage bucket: `profiles`
- Public URL format: `https://{project}.supabase.co/storage/v1/object/public/profiles/{filename}`
- **Setup Required:** Create a `profiles` bucket in Supabase Storage

### 2. Local Storage (Fallback)
- If Supabase Storage is unavailable, files are saved locally
- Location: `uploads/profiles/`
- Accessible at: `http://localhost:3000/uploads/profiles/{filename}`

---

## Testing with Postman - Step by Step

1. Open Postman
2. Create new request
3. Set method to **POST**
4. Enter URL: `http://localhost:3000/api/auth/complete-register`
5. Go to **Body** tab
6. Select **form-data**
7. Add these fields:

| Key | Type | Value |
|-----|------|-------|
| id | Text | `your-user-uuid` |
| profile_picture | **File** | Select your image file |
| name | Text | `John Doe` (optional) |
| joyer_location | Text | `New York, USA` (optional) |
| joyer_status | Text | `Celebrity` (optional) |
| title | Text | `title-id-123` (optional) |

8. Click **Send**

**Important:** Make sure `profile_picture` is set to **File** type, not Text!

---

## Quick Test Script

Save this as `test-upload.sh`:

```bash
#!/bin/bash

USER_ID="your-user-uuid-here"
IMAGE_PATH="./test-image.jpg"

curl -X POST http://localhost:3000/api/auth/complete-register \
  -F "id=$USER_ID" \
  -F "profile_picture=@$IMAGE_PATH" \
  -F "name=Test User" \
  -F "joyer_location=Test Location" \
  -F "joyer_status=Classic"
```

Make it executable and run:
```bash
chmod +x test-upload.sh
./test-upload.sh
```

---

## Troubleshooting

### Issue: "No file provided"
**Solution:** Make sure the field name is exactly `profile_picture` and the file is attached.

### Issue: "Invalid file type"
**Solution:** Use JPEG, PNG, GIF, or WebP format only.

### Issue: "File size exceeds 5MB limit"
**Solution:** Compress or resize your image before uploading.

### Issue: Request fails with 400 error
**Solution:** 
- Check that `id` field is provided and valid UUID
- Verify Content-Type is `multipart/form-data`
- Ensure file field name is `profile_picture`

---

## Example: Complete HTML Form

```html
<!DOCTYPE html>
<html>
<head>
    <title>Upload Profile Picture</title>
</head>
<body>
    <form id="uploadForm">
        <input type="text" name="id" placeholder="User ID" required />
        <input type="file" name="profile_picture" accept="image/*" />
        <input type="text" name="name" placeholder="Name" />
        <input type="text" name="joyer_location" placeholder="Location" />
        <select name="joyer_status">
            <option value="Classic">Classic</option>
            <option value="Celebrity">Celebrity</option>
            <option value="Proficient">Proficient</option>
            <option value="Leader">Leader</option>
            <option value="Provider">Provider</option>
        </select>
        <input type="text" name="title" placeholder="Title ID" />
        <button type="submit">Upload</button>
    </form>

    <script>
        document.getElementById('uploadForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(e.target);
            
            try {
                const response = await fetch('http://localhost:3000/api/auth/complete-register', {
                    method: 'POST',
                    body: formData
                });
                
                const result = await response.json();
                console.log('Success:', result);
                alert('Upload successful!');
            } catch (error) {
                console.error('Error:', error);
                alert('Upload failed!');
            }
        });
    </script>
</body>
</html>
```

---

## Need Help?

If you encounter any issues:
1. Check the server logs for error messages
2. Verify your Supabase Storage bucket is set up correctly
3. Ensure the uploads directory has write permissions
4. Check that the file meets size and format requirements

