import { IPluginContext } from "@tarojs/service";
import { RouteKey, MockServiceOptions, RouteOptions } from "./type";
import http, { Server } from "http";
import { loadRouteOptions, getRouteByKey } from "./routes";

const getRequestBody = async (req: http.IncomingMessage) => {
  return new Promise((resolve, reject) => {
    let body: Record<string, any> = {};
    if (["POST", "PUT"].includes(req.method || "")) {
      const chunks: Buffer[] = [];
      req.on("data", (chunk) => {
        chunks.push(Buffer.from(chunk));
      });
      req.on("end", () => {
        body = JSON.parse(Buffer.concat(chunks).toString());
        resolve(body);
      });
      req.on("error", (err) => {
        console.error("Mock 服务请求体解析错误:", err);
        reject(err);
      });
    } else {
      const url = new URL(req.url!, `http://${req.headers.host}`);
      resolve(Object.fromEntries(url.searchParams.entries()));
    }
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
  route: ReturnType<typeof getRouteByKey>,
  req: http.IncomingMessage,
) => {
  if (typeof route !== "function") return route;
  const body = await getRequestBody(req);
  console.log("Mock 请求参数: ", body);
  return await route(body, req.headers);
};

const handleRequest = async (
  req: http.IncomingMessage,
  res: http.ServerResponse,
) => {
  const { url, method = "GET" } = req;
  const { pathname } = new URL(url, `http://${req.headers.host}`);

  if (method === "OPTIONS") return handleOptionsRequest(res);

  const key = `${method.toUpperCase()} ${pathname}` as RouteKey;

  console.log("Mock 请求: ", key);

  const route = getRouteByKey(key);
  if (!route) return handleNotFoundRequest(res);

  let result = await getResponse(route, req);
  res.statusCode = 200;
  res.end(JSON.stringify(result));
  console.log(`Mock 请求 ${key} 处理完成, 返回结果: ${JSON.stringify(result)}`);
};

let server: http.Server | null = null;
export const startServe = async (
  ctx: IPluginContext,
  options: MockServiceOptions,
) => {
  await loadRouteOptions(options);
  server = http.createServer(async (req, res) => {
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
    handleRequest(req, res);
  });
  server.listen(options.port, options.host, () => {
    console.log(
      ctx,
      `mock 服务启动成功， 地址：http://${options.host}:${options.port}`,
    );
  });
  server.on("close", () => {
    console.log("mock 服务已停止");
  });
};

export const stopServer = () => {
  if (server) {
    server.close(() => {
      console.log("mock 服务已停止");
    });
  }
};
