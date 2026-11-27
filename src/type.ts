type Methods = "GET" | "POST" | "PUT" | "DELETE";

export type RouteKey = `${Methods} ${string}`;

export type RouteOptions = Record<
  RouteKey,
  any | ((req: Request) => any | Promise<any>)
>;


export interface MockServiceOptions {
  host: string;
  port: number;
  mocks?: RouteOptions;
  mockDir?: string;
}

