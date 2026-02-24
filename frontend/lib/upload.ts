const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8080";

type UploadArgs = {
  token: string;
  file: File;
  ttl: number;
  clientId: string;
  onProgress?: (progress: number) => void;
};

export const uploadImageWithProgress = ({
  token,
  file,
  ttl,
  clientId,
  onProgress,
}: UploadArgs) =>
  new Promise<any>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/api/messages/image`, true);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.round((event.loaded / event.total) * 100);
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const payload = JSON.parse(xhr.responseText || "{}");
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(payload);
        } else {
          reject(new Error(payload.error || "Upload failed"));
        }
      } catch (error) {
        reject(new Error("Upload failed"));
      }
    };

    xhr.onerror = () => reject(new Error("Network error"));

    const form = new FormData();
    form.append("image", file);
    form.append("ttl", String(ttl));
    form.append("clientId", clientId);
    xhr.send(form);
  });
