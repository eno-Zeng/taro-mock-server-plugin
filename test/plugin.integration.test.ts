import chalk from "chalk";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import http from "node:http";
import TaroPlugin from "../src/index";
import { stopServer } from "../src/server";
import { useLogger } from "../src/log";
import SimulationTaroServer from "./simulation-taro-server";
import { resolve } from "node:path";

const commonOptions = {
  host: "localhost",
  port: 3000,
};

const baseUrl = `http://${commonOptions.host}:${commonOptions.port}`;

describe("mock 服务测试", async () => {
  await test("日志开关工具 useLogger", async (t) => {
    const { logger, initLogger } = useLogger();

    const originalLog = console.log;
    let logged: unknown[][] = [];
    console.log = (...args: unknown[]) => {
      logged.push(args);
    };
    t.after(() => {
      console.log = originalLog;
    });

    await t.test("默认关闭时 logger 不输出", () => {
      logged = [];
      initLogger(false);
      logger("should-not-log");
      assert.equal(logged.length, 0, "默认关闭时不应输出日志");
    });

    await t.test("initLogger(true) 后 logger 输出", () => {
      logged = [];
      initLogger(true);
      logger("should-log");
      assert.equal(logged.length, 1, "启用后应输出日志");
      assert.deepEqual(logged[0], ["should-log"]);
    });

    await t.test("initLogger(false) 后再次静默", () => {
      logged = [];
      initLogger(false);
      logger("should-not-log-again");
      assert.equal(logged.length, 0, "关闭后不应再输出日志");
    });
  });

  await test("缺 helper 时加载 .ts 文件抛错", async () => {
    // 直接调用 loadRouteOptions，不传入 helper，mockDir 指向包含 .ts 的目录
    const { loadRouteOptions } = await import("../src/routes");
    await assert.rejects(
      () => loadRouteOptions({ mockDir: resolve(__dirname, "mocks") }),
      (error: any) => {
        assert.equal(
          error.message,
          "加载 TypeScript mock 文件需要 Taro 插件上下文",
        );
        return true;
      },
    );
  });

  await test("非法 options 触发 joi 校验失败", async () => {
    // port 必须是 number，传字符串应在插件注册阶段抛错
    const simulationTaroServer = new SimulationTaroServer([
      TaroPlugin,
      {
        ...commonOptions,
        port: "not-a-number" as any,
        mocks: {},
      },
    ]);
    await assert.rejects(
      () => simulationTaroServer.start(),
      (error: any) => {
        assert.ok(
          error.message.includes("port"),
          `错误信息应包含 port，实际: ${error.message}`,
        );
        return true;
      },
    );
  });

  await test("测试插件服务启动", async (t) => {
    await t.test("测试返回格式", async (t) => {
      t.after(() => {
        stopServer();
      });
      const simulationTaroServer = new SimulationTaroServer([
        TaroPlugin,
        {
          ...commonOptions,
          mocks: {
            "GET /": () => "",
          },
        },
      ]);
      await simulationTaroServer.start();

      try {
        const res = await fetch(`${baseUrl}/`);
        assert.equal(res.ok, true, "Mock 服务启动失败");
        assert.equal(
          res.headers.get("access-control-allow-origin"),
          "*",
          "缺少 CORS 响应头",
        );
        assert.equal(
          res.headers.get("content-type"),
          "application/json",
          "Content-Type 不正确",
        );
      } catch (error) {
        console.error(chalk.red(error));
        throw error;
      }
    });
    await t.test("端口被占用时 startServe reject", async (t) => {
      // 用原生 http.Server 占用端口，避免污染插件内部的全局 server 引用
      const occupyServer = http.createServer();
      await new Promise<void>((resolve) => {
        occupyServer.listen(commonOptions.port, commonOptions.host, resolve);
      });

      t.after(async () => {
        await new Promise<void>((resolve) => {
          occupyServer.close(() => resolve());
        });
        stopServer();
      });

      // 插件尝试在同一端口启动，应在 listen 阶段报 EADDRINUSE
      const simulationTaroServer = new SimulationTaroServer([
        TaroPlugin,
        {
          ...commonOptions,
          mocks: { "GET /": () => "" },
        },
      ]);
      await assert.rejects(
        () => simulationTaroServer.start(),
        (error: any) => {
          assert.equal(
            error.code,
            "EADDRINUSE",
            `应返回 EADDRINUSE，实际 code: ${error.code}`,
          );
          return true;
        },
      );
    });
  });

  await test("测试 options 参数有效性", async (t) => {
    await t.test("测试 mocks 参数是否生效", async (t) => {
      t.after(() => {
        stopServer();
      });
      const simulationTaroServer = new SimulationTaroServer([
        TaroPlugin,
        {
          ...commonOptions,
          mocks: {
            "GET /api/mocks": () => "mocks",
          },
        },
      ]);

      await simulationTaroServer.start();

      const mocksRes = await fetch(`${baseUrl}/api/mocks`);
      const mocksData = await mocksRes.json();
      assert.equal(mocksRes.ok, true, "无法访问接口");
      assert.equal(mocksRes.status, 200, "接口状态码错误");
      assert.equal(mocksData, "mocks", "接口返回值错误");
    });

    await t.test("测试 mockDir 参数是否生效", async (t) => {
      t.after(() => {
        stopServer();
      });
      const simulationTaroServer = new SimulationTaroServer([
        TaroPlugin,
        {
          ...commonOptions,
          mockDir: resolve(__dirname, "./mock-dir"),
        },
      ]);

      await simulationTaroServer.start();

      const mockDirRes = await fetch(`${baseUrl}/api/mock-dir`);
      const mockDirData = await mockDirRes.json();
      assert.equal(mockDirRes.ok, true, "无法访问接口");
      assert.equal(mockDirRes.status, 200, "接口状态码错误");
      assert.equal(mockDirData, "mock-dir", "接口返回值错误");
    });

    await t.test("测试 mocks 优先级大于 mockDir", async (t) => {
      t.after(() => {
        stopServer();
      });
      const simulationTaroServer = new SimulationTaroServer([
        TaroPlugin,
        {
          ...commonOptions,
          mocks: {
            "GET /api/mocks": () => "mocks",
          },
          mockDir: resolve(__dirname, "./mock-dir"),
        },
      ]);

      await simulationTaroServer.start();

      const mocksRes = await fetch(`${baseUrl}/api/mocks`);
      assert.equal(mocksRes.status, 200, "mocks 路由不可用");

      const mockDirRes = await fetch(`${baseUrl}/api/mock-dir`);
      assert.equal(mockDirRes.status, 404, "mock-dir 没有被 mocks 覆盖");
    });
  });

  await test("测试 .js / .json mock 文件加载", async (t) => {
    t.after(() => {
      stopServer();
    });
    const simulationTaroServer = new SimulationTaroServer([
      TaroPlugin,
      {
        ...commonOptions,
        mockDir: resolve(__dirname, "mock-js"),
      },
    ]);
    await simulationTaroServer.start();

    await t.test(".js 导出的路由可用", async () => {
      const res = await fetch(`${baseUrl}/api/js-route`);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body, "loaded-from-js");
    });

    await t.test(".json 导出的静态值路由可用", async () => {
      const res = await fetch(`${baseUrl}/api/json-route`);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body, "loaded-from-json");
    });
  });

  await test("测试多 mock 文件合并", async (t) => {
    t.after(() => {
      stopServer();
    });
    const simulationTaroServer = new SimulationTaroServer([
      TaroPlugin,
      {
        ...commonOptions,
        mockDir: resolve(__dirname, "mocks"),
      },
    ]);
    await simulationTaroServer.start();

    const routeRes = await fetch(`${baseUrl}/api/route`);
    assert.equal(routeRes.status, 200, "route 路由不可用");
    const routeData = await routeRes.json();
    assert.equal(routeData, "route-get", "route 路由返回值错误");
    const otherRes = await fetch(`${baseUrl}/api/other`);
    assert.equal(otherRes.status, 200, "other 路由不可用");
    const otherData = await otherRes.json();
    assert.equal(otherData, "other-get", "other 路由返回值错误");
  });

  await test("测试各种请求情况", async (t) => {
    t.after(() => {
      stopServer();
    });
    const simulationTaroServer = new SimulationTaroServer([
      TaroPlugin,
      {
        ...commonOptions,
        mockDir: resolve(__dirname, "mocks"),
      },
    ]);
    await simulationTaroServer.start();

    await t.test("OPTIONS 预检请求返回 204", async () => {
      const res = await fetch(`${baseUrl}/api/route`, { method: "OPTIONS" });
      assert.equal(res.status, 204, "OPTIONS 预检请求状态码非 204");
      assert.equal(
        res.headers.get("access-control-allow-methods"),
        "GET, POST, PUT, DELETE, PATCH, OPTIONS",
        "OPTIONS 预检请求允许的方法错误",
      );
      assert.equal(
        res.headers.get("access-control-allow-headers"),
        "Content-Type, Authorization",
        "OPTIONS 预检请求允许的请求头错误",
      );
    });

    await t.test("测试 GET 请求", async () => {
      const res = await fetch(`${baseUrl}/api/route`);
      assert.equal(res.status, 200, "GET route 接口不可用");
      const body = await res.json();
      assert.equal(body, "route-get", "GET route 接口返回值错误");
    });

    await t.test("测试 POST 请求", async () => {
      const res = await fetch(`${baseUrl}/api/route`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      assert.equal(res.status, 200, "POST route 接口不可用");
      const body = await res.json();
      assert.equal(body, "route-post", "POST route 接口返回值错误");
    });

    await t.test("测试 PUT 请求", async () => {
      const res = await fetch(`${baseUrl}/api/route`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
      });
      assert.equal(res.status, 200, "PUT route 接口不可用");
      const body = await res.json();
      assert.equal(body, "route-put", "PUT route 接口返回值错误");
    });

    await t.test("测试 DELETE 请求", async () => {
      const res = await fetch(`${baseUrl}/api/route`, {
        method: "DELETE",
      });
      assert.equal(res.status, 200, "DELETE route 接口不可用");
      const body = await res.json();
      assert.equal(body, "route-delete", "DELETE route 接口返回值错误");
    });

    await t.test("测试 PATCH 请求", async () => {
      const res = await fetch(`${baseUrl}/api/route`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      });
      assert.equal(res.status, 200, "PATCH route 接口不可用");
      const body = await res.json();
      assert.equal(body, "route-patch", "PATCH route 接口返回值错误");
    });

    await t.test("测试 GET 请求 query 参数", async () => {
      const res = await fetch(`${baseUrl}/api/list?page=1&size=10`);
      assert.equal(res.status, 200, "GET list 接口不可用");
      const body = await res.json();
      assert.deepEqual(body, { page: 1, size: 10 }, "GET list 接口返回值错误");
    });

    await t.test("测试 POST 请求 body 参数", async () => {
      const res = await fetch(`${baseUrl}/api/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: 1 }),
      });
      assert.equal(res.status, 200, "POST create 接口不可用");
      const body = await res.json();
      assert.deepEqual(body, { id: 1 }, "POST create 接口返回值错误");
    });

    await t.test("测试异步请求", async () => {
      const res = await fetch(`${baseUrl}/api/async`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: 1 }),
      });
      assert.equal(res.status, 200, "POST async 接口不可用");
      const body = await res.json();
      assert.deepEqual(body, { id: 1 }, "POST async 接口返回值错误");
    });

    await t.test("handler 报错 返回 500", async () => {
      const res = await fetch(`${baseUrl}/api/error`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      assert.equal(
        res.status,
        500,
        `期望返回 500 状态码，实际返回 ${res.status}`,
      );
    });

    await t.test("未知请求返回 404", async () => {
      const res = await fetch(`${baseUrl}/api/not-found`);
      assert.equal(
        res.status,
        404,
        `期望返回 404 状态码，实际返回 ${res.status}`,
      );
    });

    await t.test("非法 JSON 请求体返回 400", async () => {
      const res = await fetch(`${baseUrl}/api/route`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{invalid json",
      });
      assert.equal(
        res.status,
        400,
        `非法 JSON 请求体期望返回 400 状态码，实际返回 ${res.status}`,
      );
    });
  });
});
