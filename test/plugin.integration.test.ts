import chalk from "chalk";
import assert from "node:assert/strict";
import { describe, after, test } from "node:test";
import TaroPlugin from "../src/index";
import { stopServer } from "../src/server";
import SimulationTaroServer from "./simulation-taro-server";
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
