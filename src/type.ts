type Methods = "GET" | "POST" | "PUT" | "DELETE";

export type MockItemKey = `${Methods} ${string}`;

export interface MockServiceOptions {
  host: string;
  port: number;
  mocks?: MockItem;
  mockDir?: string;
}

export type MockItem = Record<
  MockItemKey,
  any | ((req: Request) => any | Promise<any>)
>;
