const API_BASE =
  process.env.NEXT_PUBLIC_GRAPHQL_URL?.replace(/\/graphql$/, "") ??
  "http://localhost:8000";

export type UploadReceiptResponse = {
  billId: number;
  jobId: number;
  status: string;
};

export async function uploadReceipt(
  groupId: string,
  file: File
): Promise<UploadReceiptResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("groupId", groupId);

  const res = await fetch(`${API_BASE}/api/receipts/upload`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const text = await res.text();
    let message = `Upload failed: ${res.status}`;
    try {
      const json = JSON.parse(text);
      message = json.message ?? json.error ?? message;
    } catch {
      if (text && text.length < 200) message = text;
    }
    throw new Error(message);
  }

  return res.json();
}
