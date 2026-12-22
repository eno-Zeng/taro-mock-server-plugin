import type { IncomingHttpHeaders } from "http";

type Methods = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

export type RouteKey = `${Methods} ${string}`;

export type MockRouteHandler = (
  body: any,
  headers: IncomingHttpHeaders,
) => any | Promise<any>;

export type MockRouteResult = object | string | number | boolean | null;

export type RouteOptions = Record<
  RouteKey,
  MockRouteResult | MockRouteHandler
>;

export interface MockServiceOptions {
  host?: string;
  port?: number;
  mocks?: RouteOptions;
  mockDir?: string;
  log?: boolean;
}

