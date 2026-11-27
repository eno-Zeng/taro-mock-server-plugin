import { IPluginContext } from "@tarojs/service";
import { RouteKey, MockServiceOptions, RouteOptions } from "./type";
import http, { Server } from "http";
import { loadRouteOptions, getRouteByKey } from "./routes";

export default class MockService {
  private ctx: IPluginContext;
  private options: MockServiceOptions;
  private server: Server | null = null;



  constructor(ctx: IPluginContext, options: MockServiceOptions) {
    this.ctx = ctx;
    this.options = options;
  }

  private getRequestBody(req: http.IncomingMessage) {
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
  }

  async start() {
    await loadRouteOptions(this.options);
    this.server = http.createServer(async (req, res) => {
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

      const { url = "", method = "GET" } = req;
      const { pathname } = new URL(url, `http://${req.headers.host}`);

      if (method === "OPTIONS") {
        res.statusCode = 204;
        res.end();
        return;
      }

      const key = `${method.toUpperCase()} ${pathname}` as RouteKey;

      console.log("Mock 请求: ", key);

      const route = getRouteByKey(key);
      if (route) {
        const isFunctionHandler = typeof route === "function";
        let result;
        if (isFunctionHandler) {
          const body = await this.getRequestBody(req);
          console.log("Mock 请求参数: ", body);
          result = await route(body, req.headers);
        } else {
          result = route;
        }
        res.statusCode = 200;
        res.end(JSON.stringify(result));
        console.log(
          `Mock 请求 ${key} 处理完成, 返回结果: ${JSON.stringify(result)}`,
        );
      } else {
        res.statusCode = 404;
        res.end("404 Not Found");
        console.error(`Mock 请求 ${key} 未找到模拟数据`);
      }
    });
    this.server.listen(this.options.port, this.options.host, () => {
      console.log(
        this.ctx,
        `mock 服务启动成功， 地址：http://${this.options.host}:${this.options.port}`,
      );
    });
    this.server.on("close", () => {
      console.log("mock 服务已停止");
    });
  }

  stop() {
    if (this.server) {
      this.server.close(() => {
        console.log("mock 服务已停止");
      });
    }
  }
}
