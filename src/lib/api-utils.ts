export function apiErrorResponse(message: string, status: number, code: string) {
  return Response.json(
    {
      success: false,
      error: { code, message },
    },
    { status }
  );
}

export async function readBoundedJsonBody(
  request: Request,
  maxBytes: number
): Promise<
  | { kind: "success"; body: unknown }
  | { kind: "too-large" }
  | { kind: "invalid" }
> {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength && Number(declaredLength) > maxBytes) {
    return { kind: "too-large" };
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return { kind: "invalid" };
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;

    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      return { kind: "too-large" };
    }

    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return {
      kind: "success",
      body: JSON.parse(new TextDecoder().decode(bytes)) as unknown,
    };
  } catch {
    return { kind: "invalid" };
  }
}
