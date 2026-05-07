// Utility for uploading images to Cloudinary from the frontend
// Note: In a production app, generating signatures should happen on a secure backend to protect the API Secret.
// For this demo, we generate it on the client for speed.

const CLOUD_NAME = 'dwlxjxvb0';
const API_KEY = '444723845148469';
const API_SECRET = 'PBb8WyMOvkFi30Yw5h7t-gHMJhI';

// Simple SHA-1 hash function using Web Crypto API
async function sha1(str) {
  const buffer = new TextEncoder().encode(str);
  const hashBuffer = await crypto.subtle.digest('SHA-1', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

export const uploadToCloudinary = async (file) => {
  try {
    const timestamp = Math.round((new Date).getTime() / 1000);
    
    // Create signature string
    const signatureStr = `timestamp=${timestamp}${API_SECRET}`;
    const signature = await sha1(signatureStr);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', API_KEY);
    formData.append('timestamp', timestamp);
    formData.append('signature', signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    const data = await response.json();
    if (data.secure_url) {
      return data.secure_url;
    } else {
      throw new Error(data.error?.message || 'Failed to upload to Cloudinary');
    }
  } catch (error) {
    console.error("Cloudinary upload error:", error);
    throw error;
  }
};
