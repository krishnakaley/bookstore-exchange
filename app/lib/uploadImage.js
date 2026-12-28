// Uploads an image to Cloudinary using a signature from our own server
export async function uploadImage(file, kind) {
  const signResponse = await fetch('/api/upload-signature', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind }),
  });
  const signed = await signResponse.json();
  if (!signResponse.ok) {
    throw new Error(signed.error || 'Image upload failed.');
  }

  const formData = new FormData();
  formData.append('file', file);
  for (const [name, value] of Object.entries(signed.fields)) {
    formData.append(name, value);
  }

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`,
    { method: 'POST', body: formData }
  );
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || 'Image upload failed.');
  }
  return data;
}
