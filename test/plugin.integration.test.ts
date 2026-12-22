import chalk from "chalk";
import type { IPluginContext } from "@tarojs/service";
import type { OutgoingHttpHeaders } from "node:http";
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import { describe, after, test } from "node:test";
import TaroPlugin from "../src/index";
import { stopServer } from "../src/server";
import SimulationTaroServer from "./simulation-taro-server";
import type { MockServiceOptions } from "../src/type";
import { userList } from "./mock/constant";
import mocks from './mock';
import { resolve } from "node:path";

const commonOptions = {
  host: "localhost",
  port: 3000,
};

describe("mock 服务测试", async () => {
  after(() => {
    setTimeout(() => {
      process.exit(0);
    });
  })

  await test("mock 服务启动测试", async (t) => {
    t.after(() => {
      stopServer();
    })
    const simulationTaroServer = new SimulationTaroServer([TaroPlugin, {
      ...commonOptions,
      mocks: {
        "GET /": () => "",
      }
    }]);
    await simulationTaroServer.start();
    console.log('mock 服务启动测试-taro 服务启动')
    
    const { host, port } = commonOptions;
    const baseUrl = `http://${host}:${port}`;
    try {
      console.log('mock 服务启动测试-测试 / 接口')
      const res = await fetch(`${baseUrl}/`);
      assert.equal(res.ok, true, "Mock 服务启动失败");
      console.log('mock 服务启动测试-测试 / 接口-通过')
    } catch (error) {
      console.error(chalk.red(error));
      throw error;
    } finally {
      await stopServer();
    }
  });
  
  await test("测试 mocks 参数", async (t) => {
    t.after(() => {
      stopServer();
    })
    const simulationTaroServer = new SimulationTaroServer([TaroPlugin, {
      ...commonOptions,
      mocks,
    }]);
    
    await simulationTaroServer.start();
    const { host, port } = commonOptions;
    const baseUrl = `http://${host}:${port}`;
    
    await t.test("users 接口测试", async () => {
      const usersRes = await fetch(`${baseUrl}/api/users`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });
      const users = await usersRes.json();
      try {
        assert.deepEqual(users, userList, new Error("users 接口测试不通过"));
      } catch (error) {
        console.error(chalk.red(error));
        throw error;
      }
    });
  
    await t.test("user 接口测试", async () => {
      try {
        const userRes = await fetch(`${baseUrl}/api/user`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ id: 1 }),
        });
        const user = await userRes.json();
        assert.deepEqual(user, userList[0], new Error("user 接口测试不通过"));
      } catch (error) {
        console.error(chalk.red(error));
        throw error;
      }
    });
  });
  
  await test("测试 mockDir 参数", async (t) => {
    t.after(() => {
      stopServer();
    })
    const simulationTaroServer = new SimulationTaroServer([TaroPlugin, {
      ...commonOptions,
      mockDir: resolve(__dirname, "mock"),
    }]);
    await simulationTaroServer.start();
    const { host, port } = commonOptions;
    const baseUrl = `http://${host}:${port}`;
    
    await t.test("users 接口测试", async () => {
      const usersRes = await fetch(`${baseUrl}/api/users`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });
      const users = await usersRes.json();
      try {
        assert.deepEqual(users, userList, new Error("users 接口测试不通过"));
      } catch (error) {
        console.error(chalk.red(error));
        throw error;
      }
    });
  
    await t.test("user 接口测试", async () => {
      try {
        const userRes = await fetch(`${baseUrl}/api/user`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ id: 1 }),
        });
        const user = await userRes.json();
        assert.deepEqual(user, userList[0], new Error("user 接口测试不通过"));
      } catch (error) {
        console.error(chalk.red(error));
        throw error;
      }
    });
  })
})


/* type BuildCompleteHandler = () => void | Promise<void>;

interface RequestOptions {
  port: number;
  method?: string;
  path?: string;
  headers?: OutgoingHttpHeaders;
  body?: string;
}

const getAvailablePort = async (): Promise<number> => {
  const server = net.createServer();
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const { port } = address;

  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  return port;
};

const createTaroContext = () => {
  let buildCompleteHandler: BuildCompleteHandler | undefined;
  let schemaRegistered = false;
  const ctx = {
    helper: {},
    addPluginOptsSchema(registerSchema: unknown) {
      assert.equal(typeof registerSchema, "function");
      schemaRegistered = true;
    },
    onBuildComplete(handler: BuildCompleteHandler) {
      buildCompleteHandler = handler;
    },
  } as unknown as IPluginContext;

  return {
    ctx,
    async runBuildComplete() {
      assert.equal(schemaRegistered, true);
      assert.ok(buildCompleteHandler);
      await buildCompleteHandler();
    },
  };
};

const request = ({
  port,
  method = "GET",
  path = "/",
  headers,
  body,
}: RequestOptions) =>
  new Promise<{ statusCode: number | undefined; body: string }>(
    (resolve, reject) => {
      const req = http.request(
        { host: "127.0.0.1", port, method, path, headers, agent: false },
        (res) => {
          const chunks: Buffer[] = [];
          res.on("data", (chunk) => chunks.push(chunk));
          res.on("end", () => {
            resolve({
              statusCode: res.statusCode,
              body: Buffer.concat(chunks).toString(),
            });
          });
          res.on("error", reject);
        },
      );

      req.on("error", reject);
      if (body !== undefined) req.write(body);
      req.end();
    },
  );

test("插件参数可启动 Mock 服务，处理 API 请求并关闭服务", async (t) => {
  const port = await getAvailablePort();
  const { ctx, runBuildComplete } = createTaroContext();

  t.after(stopServer);
  registerMockPlugin(ctx, {
    host: "127.0.0.1",
    port,
    mocks: {
      "POST /api/users": (body, headers) => ({
        id: 1,
        name: body.name,
        authorization: headers.authorization,
      }),
    },
  });

  await runBuildComplete();

  const response = await request({
    port,
    method: "POST",
    path: "/api/users",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer integration-test",
    },
    body: JSON.stringify({ name: "Taro" }),
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(response.body), {
    id: 1,
    name: "Taro",
    authorization: "Bearer integration-test",
  });

  stopServer();
  await assert.rejects(request({ port, path: "/api/users" }));
}); */