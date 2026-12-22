import type { IPluginContext } from "@tarojs/service";
import type { MockServiceOptions, RouteKey } from "./type";
import { DEFAULT_MOCK_SERVICE_OPTIONS } from "./constants";
import http from "http";
import { loadRouteOptions, getRouteByKey } from "./routes";
import { log } from "./log";

class InvalidRequestBodyError extends Error {}

const BODY_METHODS = ["POST", "PUT", "PATCH", "DELETE"];

const getRequestUrl = (req: http.IncomingMessage) =>
  new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

const getRequestBody = async (req: http.IncomingMessage): Promise<any> => {
  return new Promise((resolve, reject) => {
    const query = Object.fromEntries(getRequestUrl(req).searchParams.entries());
    if (!BODY_METHODS.includes(req.method?.toUpperCase() || "")) {
      resolve(query);
      return;
    }

    const chunks: Buffer[] = [];
    req.on("data", (chunk) => {
      chunks.push(Buffer.from(chunk));
    });
    req.on("end", () => {
      const rawBody = Buffer.concat(chunks).toString();
      if (!rawBody.trim()) {
        resolve(query);
        return;
      }

      try {
        resolve(JSON.parse(rawBody));
      } catch {
        reject(new InvalidRequestBodyError("请求体必须是有效的 JSON"));
      }
    });
    req.on("error", (err) => {
      console.error("Mock 服务请求体读取错误:", err);
      reject(err);
    });
  });
};

const handleOptionsRequest = (res: http.ServerResponse) => {
  res.statusCode = 204;
  res.end();
};

const handleNotFoundRequest = (res: http.ServerResponse) => {
  res.statusCode = 404;
  res.end("404 Not Found");
};

const getResponse = async (
  route: Exclude<ReturnType<typeof getRouteByKey>, undefined>,
  req: http.IncomingMessage,
  logEnabled: boolean,
) => {
  if (typeof route !== "function") return route;
  const body = await getRequestBody(req);
  log(logEnabled, "Mock 请求参数: ", body);
  return await route(body, req.headers);
};

const handleRequest = async (
  req: http.IncomingMessage,
  res: http.ServerResponse,
  logEnabled: boolean,
) => {
  const { method = "GET" } = req;
  const { pathname } = getRequestUrl(req);

  if (method === "OPTIONS") return handleOptionsRequest(res);

  const key = `${method.toUpperCase()} ${pathname}` as RouteKey;
  log(logEnabled, "Mock 请求: ", key);

  const route = getRouteByKey(key);
  if (route === undefined) return handleNotFoundRequest(res);

  const result = await getResponse(route, req, logEnabled);
  const responseBody = JSON.stringify(result) ?? "";
  res.statusCode = 200;
  res.end(responseBody);
  log(
    logEnabled,
    `Mock 请求 ${key} 处理完成, 返回结果: ${responseBody}`,
  );
};

const handleRequestError = (error: unknown, res: http.ServerResponse) => {
  console.error("Mock 请求处理失败:", error);
  if (res.headersSent) {
    res.end();
    return;
  }

  const isBadRequest = error instanceof InvalidRequestBodyError;
  res.statusCode = isBadRequest ? 400 : 500;
  res.end(
    JSON.stringify({
      error: isBadRequest ? error.message : "Internal Server Error",
    }),
  );
};

let server: http.Server | null = null;
export const startServe = async (
  ctx: IPluginContext,
  options: MockServiceOptions = {},
) => {
  await loadRouteOptions(options, ctx.helper);
  const host = options.host ?? DEFAULT_MOCK_SERVICE_OPTIONS.host;
  const port = options.port ?? DEFAULT_MOCK_SERVICE_OPTIONS.port;
  const logEnabled = options.log ?? DEFAULT_MOCK_SERVICE_OPTIONS.log;
  const currentServer = http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, DELETE, PATCH, OPTIONS",
    );
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization",
    );
    res.setHeader("Content-Type", "application/json");
    void handleRequest(req, res, logEnabled).catch((error) => {
      handleRequestError(error, res);
    });
  });
  server = currentServer;

  currentServer.on("error", (error) => {
    console.error("mock 服务运行错误:", error);
  });
  currentServer.on("close", () => {
    if (server === currentServer) server = null;
    log(logEnabled, "mock 服务已停止");
  });

  await new Promise<void>((resolve, reject) => {
    const onStartupError = (error: Error) => {
      if (server === currentServer) server = null;
      reject(error);
    };
    currentServer.once("error", onStartupError);
    currentServer.listen(port, host, () => {
      currentServer.off("error", onStartupError);
      log(logEnabled, `mock 服务启动成功，地址：http://${host}:${port}`);
      resolve();
    });
  });
};

export const stopServer = () => {
  const currentServer = server;
  if (!currentServer) return;
  server = null;
  if (currentServer.listening) currentServer.close();
};
