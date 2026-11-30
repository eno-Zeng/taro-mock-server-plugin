import type { IPluginContext } from "@tarojs/service";
import type { MockServiceOptions, RouteKey, RouteOptions } from "./type";
import { DEFAULT_MOCK_SERVICE_OPTIONS } from "./constants";
import fs from "fs";
import path from "path";

let routeOptions: RouteOptions = {};

const loadFileList = (filePathList: string[]) =>
  Promise.all(filePathList.map((file) => import(file)));

const registerTypeScriptMocks = (
  mockDir: string,
  filePathList: string[],
  helper?: IPluginContext["helper"],
) => {
  if (!filePathList.some((file) => path.extname(file) === ".ts")) return;
  if (!helper) {
    throw new Error("加载 TypeScript mock 文件需要 Taro 插件上下文");
  }

  const mockDirPrefix = mockDir.endsWith(path.sep)
    ? mockDir
    : `${mockDir}${path.sep}`;
  helper.createSwcRegister({
    only: [(filePath: string) => path.resolve(filePath).startsWith(mockDirPrefix)],
  });
};

export const loadRouteOptions = async (
  options: MockServiceOptions = {},
  helper?: IPluginContext["helper"],
) => {
  const { mocks, mockDir = DEFAULT_MOCK_SERVICE_OPTIONS.mockDir } = options;
  if (mocks) {
    routeOptions = { ...mocks };
    return routeOptions;
  }

  const absoluteMockDir = path.resolve(process.cwd(), mockDir);
  const filePathList = fs
    .readdirSync(absoluteMockDir)
    .filter((file) => [".ts", ".js", ".json"].includes(path.extname(file)))
    .map((file) => path.join(absoluteMockDir, file));

  registerTypeScriptMocks(absoluteMockDir, filePathList, helper);
  const routeList = await loadFileList(filePathList);
  const nextRouteOptions: RouteOptions = {};
  routeList.forEach((route) => {
    Object.assign(nextRouteOptions, route.default);
  });
  routeOptions = nextRouteOptions;
  return routeOptions;
};

export const getRouteByKey = (
  key: RouteKey,
): RouteOptions[RouteKey] | undefined => routeOptions[key];
