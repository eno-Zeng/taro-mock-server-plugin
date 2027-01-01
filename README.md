# taro-mock-server-plugin

[English](./README.en.md) | 简体中文

一个用于 Taro 项目的本地 HTTP Mock 服务插件。Taro 构建完成后，插件会根据配置启动 Mock 服务，并通过 `请求方法 + 请求路径` 匹配接口。

## 特性

- 支持 `GET`、`POST`、`PUT`、`DELETE`、`PATCH` 请求
- 支持静态响应、同步或异步处理函数
- 支持在 Taro 配置中内联定义接口，或从目录加载 `.ts`、`.js`、`.json` 文件
- 支持 TypeScript Mock 文件和类型定义
- 自动处理 JSON 请求体、查询参数和 JSON 响应
- 内置 CORS 响应头
- 支持通过 `log` 配置开启服务与请求日志

## 环境要求

- Node.js >= 18
- `@tarojs/service` ^3.6.0 或 ^4.0.0

## 安装

```bash
npm install --save-dev taro-mock-server-plugin
```

也可以使用 pnpm 或 Yarn：

```bash
pnpm add -D taro-mock-server-plugin
yarn add -D taro-mock-server-plugin
```

## 快速开始

### 1. 注册插件

在 Taro 配置文件（通常为 `config/index.ts`）的 `plugins` 中添加插件：

```ts
export default {
  plugins: [
    [
      "taro-mock-server-plugin",
      {
        host: "localhost",
        port: 3000,
        mockDir: "mock",
        log: true,
      },
    ],
  ],
};
```

### 2. 创建 Mock 接口

在 Taro 项目根目录创建 `mock/index.ts`。`mock` 是默认目录名，`mockDir` 是用于自定义目录的配置项：

```ts
import type { RouteOptions } from "taro-mock-server-plugin";

const mocks: RouteOptions = {
  "GET /api/user": {
    code: 0,
    data: {
      id: 1,
      name: "Taro",
    },
  },
  "POST /api/login": async (body) => {
    return {
      code: 0,
      data: {
        token: "mock-token",
      },
      received: body,
    };
  },
};

export default mocks;
```

`.ts` 和 `.js` 文件必须通过 `export default` 导出一个路由对象，`.json` 文件则直接定义路由对象。路由键由请求方法和请求路径组成，中间使用一个空格分隔。匹配前会将实际请求的方法统一转换为大写，因此不限制实际请求方法的大小写：

```ts
const mocks = {
  "GET /api/list": { code: 0, data: [] },
  "POST /api/list": { code: 0 },
};

export default mocks;
```

### 3. 启动 Taro 构建

正常执行 Taro 开发或构建命令。构建完成后，插件会启动 Mock 服务，默认地址为：

```text
http://localhost:3000
```

例如，访问 `GET http://localhost:3000/api/user` 即可得到上面配置的响应。

## 配置项

| 配置项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `host` | `string` | `"localhost"` | Mock 服务监听地址 |
| `port` | `number` | `3000` | Mock 服务监听端口 |
| `mockDir` | `string` | `"mock"` | Mock 文件目录，相对于执行 Taro 命令时的工作目录解析 |
| `mocks` | `RouteOptions` | `undefined` | 内联路由配置；设置后不会加载 `mockDir` |
| `log` | `boolean` | `false` | 是否输出服务启动、请求、响应和停止等常规日志 |

### 日志

默认不输出常规日志。需要排查 Mock 请求时，可在插件配置中设置 `log: true`：

```ts
{
  host: "localhost",
  port: 3000,
  mockDir: "mock",
  log: true,
}
```

开启后，插件会输出服务启动与停止、请求路由、传给动态处理函数的请求体或查询参数，以及成功响应结果。请求处理和服务运行错误仍会输出错误日志，不受 `log` 开关影响。

### 从目录加载

未配置 `mocks` 时，插件会读取 `mockDir` 配置的目录（默认为 `mock`）下的所有 `.ts`、`.js` 和 `.json` 文件，并合并其中的路由配置。

- 仅读取目录第一层，不递归读取子目录。
- `.ts` 和 `.js` 文件需要默认导出路由对象，`.json` 文件直接定义路由对象。
- JSON 文件仅适用于静态响应；需要动态处理函数时，请使用 `.ts` 或 `.js`。
- 目录必须存在；未使用目录加载时，可改用内联 `mocks`。

目录示例：

```text
mock/
├── index.ts
├── user.ts
├── order.js
└── product.json
```

例如 `mock/product.json`：

```json
{
  "GET /api/products": {
    "code": 0,
    "data": []
  }
}
```

### 内联配置

如果接口较少，可以直接在 Taro 配置中设置 `mocks`。此方式优先于 `mockDir`：

```ts
export default {
  plugins: [
    [
      "taro-mock-server-plugin",
      {
        port: 3000,
        mocks: {
          "GET /api/demo": {
            code: 0,
            data: ["foo", "bar"],
          },
        },
      },
    ],
  ],
};
```

## 动态处理函数

路由值可以是静态结果，也可以是处理函数：

```ts
import type { RouteOptions } from "taro-mock-server-plugin";

const mocks: RouteOptions = {
  "POST /api/echo": async (body, headers) => {
    return {
      code: 0,
      data: {
        body,
        authorization: headers.authorization,
      },
    };
  },
};

export default mocks;
```

处理函数接收两个参数：

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `body` | `any` | `POST`、`PUT`、`PATCH`、`DELETE` 请求为解析后的 JSON 请求体；无请求体或其他方法为查询参数对象 |
| `headers` | `IncomingHttpHeaders` | Node.js 原始请求头 |

处理函数可以返回普通值或 `Promise`，返回结果以 JSON 格式响应。支持对象、字符串、数字、布尔值和 `null`。

路径匹配只使用 URL 的路径部分，不包含查询字符串。例如，`GET /api/user?id=1` 会匹配 `GET /api/user`，处理函数收到的 `body` 为 `{ id: "1" }`。

## 响应与错误

| 情况 | HTTP 状态码 | 响应 |
| --- | --- | --- |
| 路由匹配并执行成功 | `200` | 路由结果的 JSON 序列化内容 |
| `OPTIONS` 预检请求 | `204` | 空响应 |
| 未匹配到路由 | `404` | `404 Not Found` |
| 请求体不是有效 JSON | `400` | 错误信息 |
| 路由处理函数抛出异常或服务内部错误 | `500` | `{ "error": "Internal Server Error" }` |

服务默认设置：

- `Access-Control-Allow-Origin: *`
- `Access-Control-Allow-Methods: GET, POST, PUT, DELETE, PATCH, OPTIONS`
- `Access-Control-Allow-Headers: Content-Type, Authorization`
- `Content-Type: application/json`

## 类型导出

插件导出以下 TypeScript 类型：

```ts
import type {
  MockRouteHandler,
  MockRouteResult,
  MockServiceOptions,
  RouteKey,
  RouteOptions,
} from "taro-mock-server-plugin";
```
