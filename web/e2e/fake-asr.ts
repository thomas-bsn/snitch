import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

/**
 * A synthetic OpenAI-compatible transcription server on 127.0.0.1 (#285): it lists `models`, transcribes any
 * of them into zero segments, and requires `key` as a bearer when one is given. No real model runs.
 */
export async function startFakeAsr(
  models: string[],
  key = "",
): Promise<{ url: string; close: () => Promise<void> }> {
  const server: Server = createServer((request, response) => {
    if (key && request.headers.authorization !== `Bearer ${key}`) {
      response.writeHead(401).end();
      return;
    }
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      if (request.method === "GET" && request.url === "/v1/models") {
        response
          .writeHead(200, { "Content-Type": "application/json" })
          .end(JSON.stringify({ data: models.map((id) => ({ id })) }));
        return;
      }
      const model = /name="model"\r\n\r\n([^\r]*)/.exec(body)?.[1] ?? "";
      if (
        request.method === "POST" &&
        request.url === "/v1/audio/transcriptions" &&
        models.includes(model)
      ) {
        response
          .writeHead(200, { "Content-Type": "application/json" })
          .end(JSON.stringify({ text: "", segments: [] }));
        return;
      }
      response.writeHead(404).end();
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
