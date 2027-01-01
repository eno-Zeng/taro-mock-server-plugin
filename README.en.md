# taro-mock-server-plugin

English | [简体中文](./README.md)

A Taro plugin for running a local HTTP mock server. After a Taro build completes, the plugin starts a mock server and matches requests using the `METHOD /path` route key.

## Features

- Supports `GET`, `POST`, `PUT`, `DELETE`, and `PATCH` requests
- Supports static responses and synchronous or asynchronous handlers
- Loads routes from inline Taro configuration or from `.ts`, `.js`, and `.json` files in a directory
- Supports TypeScript mock files and exported type definitions
- Handles JSON request bodies, query parameters, and JSON responses
- Includes CORS response headers
- Automatically closes the server when the process exits
- Provides optional service and request logging through the `log` option

## Requirements

- Node.js >= 18
- `@tarojs/service` ^3.6.0 or ^4.0.0

## Installation

```bash
npm install --save-dev taro-mock-server-plugin
```

You can also use pnpm or Yarn:

```bash
pnpm add -D taro-mock-server-plugin
yarn add -D taro-mock-server-plugin
```

## Quick Start

### 1. Register the plugin

Add the plugin to `plugins` in your Taro configuration file, usually `config/index.ts`:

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

### 2. Create mock routes

Create `mock/index.ts` in your Taro project root. `mock` is the default directory name, while `mockDir` is the option used to customize the directory:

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

`.ts` and `.js` files must use `export default` to export a route object, while `.json` files define the route object directly. A route key consists of an HTTP method and a request path, separated by one space. The incoming request method is converted to uppercase before matching, so its letter case is not restricted:

```ts
const mocks = {
  "GET /api/list": { code: 0, data: [] },
  "POST /api/list": { code: 0 },
};

export default mocks;
```

### 3. Run the Taro build

Run your normal Taro development or build command. Once the build completes, the plugin starts the mock server at the following address by default:

```text
http://localhost:3000
```

For example, `GET http://localhost:3000/api/user` returns the response configured above.

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `host` | `string` | `"localhost"` | Hostname on which the mock server listens |
| `port` | `number` | `3000` | Port on which the mock server listens |
| `mockDir` | `string` | `"mock"` | Mock file directory, resolved relative to the working directory where the Taro command runs |
| `mocks` | `RouteOptions` | `undefined` | Inline route configuration; when set, `mockDir` is not loaded |
| `log` | `boolean` | `false` | Enables service startup, request, response, and shutdown logs |

### Logging

Routine logs are disabled by default. To inspect mock requests, enable `log` in the plugin configuration:

```ts
{
  host: "localhost",
  port: 3000,
  mockDir: "mock",
  log: true,
}
```

When enabled, the plugin logs service startup and shutdown, request route keys, request bodies or query parameters passed to dynamic handlers, and successful response bodies. Request-handling and server errors are still logged regardless of this option.

### Loading from a directory

When `mocks` is not configured, the plugin reads every `.ts`, `.js`, and `.json` file in the directory specified by `mockDir` (which defaults to `mock`) and merges their route definitions.

- Only the first level of the directory is read; subdirectories are not traversed.
- `.ts` and `.js` files must default-export a route object, while `.json` files define the route object directly.
- JSON files are suitable for static responses only. Use `.ts` or `.js` when a dynamic handler is needed.
- TypeScript files are loaded using the SWC registration helper provided by Taro.
- The directory must exist. Use inline `mocks` instead if directory loading is not needed.

Example directory:

```text
mock/
├── index.ts
├── user.ts
├── order.js
└── product.json
```

For example, `mock/product.json` can contain:

```json
{
  "GET /api/products": {
    "code": 0,
    "data": []
  }
}
```

### Inline configuration

For a small number of endpoints, set `mocks` directly in the Taro configuration. This takes precedence over `mockDir`:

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

## Dynamic Handlers

A route value can be a static result or a handler function:

```ts
import type { MockRouteHandler } from "taro-mock-server-plugin";

const handler: MockRouteHandler = async (body, headers) => {
  return {
    code: 0,
    data: {
      body,
      authorization: headers.authorization,
    },
  };
};

export default {
  "POST /api/echo": handler,
};
```

The handler receives two arguments:

| Argument | Type | Description |
| --- | --- | --- |
| `body` | `any` | Parsed JSON body for `POST`, `PUT`, `PATCH`, and `DELETE`; a query parameter object when the body is empty or for other methods |
| `headers` | `IncomingHttpHeaders` | Raw Node.js request headers |

A handler can return a value or a `Promise`. Supported response values are objects, strings, numbers, booleans, and `null`. The result is serialized with `JSON.stringify`.

Route matching uses only the URL pathname and ignores the query string. For example, `GET /api/user?id=1` matches `GET /api/user`, and its handler receives `{ id: "1" }` as `body`.

## Responses and Errors

| Situation | HTTP status | Response |
| --- | --- | --- |
| Route matched and executed successfully | `200` | JSON-serialized route result |
| `OPTIONS` preflight request | `204` | Empty response |
| No matching route | `404` | `404 Not Found` |
| Invalid JSON request body | `400` | Error details |
| Handler exception or internal server error | `500` | `{ "error": "Internal Server Error" }` |

The server sets the following headers by default:

- `Access-Control-Allow-Origin: *`
- `Access-Control-Allow-Methods: GET, POST, PUT, DELETE, PATCH, OPTIONS`
- `Access-Control-Allow-Headers: Content-Type, Authorization`
- `Content-Type: application/json`

## Exported Types

The plugin exports the following TypeScript types:

```ts
import type {
  MockRouteHandler,
  MockRouteResult,
  MockServiceOptions,
  RouteKey,
  RouteOptions,
} from "taro-mock-server-plugin";
```
