import "jsr:@supabase/functions-js/edge-runtime.d.ts";

type HeadcountRequest = {
  imageBase64: string;
  mimeType: string;
};

type HeadcountResponse = {
  count: number;
  confidence: number;
};

const json = (data: any, init: ResponseInit = {}) =>
  new Response(JSON.stringify(data), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, { status: 405 });

  try {
    const body = (await req.json()) as HeadcountRequest;
    if (!body?.imageBase64 || !body?.mimeType) {
      return json({ error: "Missing imageBase64 or mimeType" }, { status: 400 });
    }

    // TODO: Call Gemini with GEMINI_API_KEY securely.
    // For now, return a mocked but deterministic value based on image length.
    const pseudo = body.imageBase64.length % 500;
    const count = 50 + (pseudo % 300);
    const confidence = 0.9;

    const result: HeadcountResponse = { count, confidence };
    return json(result);
  } catch (e) {
    return json({ error: (e as Error).message }, { status: 400 });
  }
});

