import { RouteOptions, RouteKey, MockServiceOptions } from "./type";
import fs from "fs";
import path from "path";

const routeOptions: RouteOptions = {};

const loadFileList = (filePathList: string[]) => Promise.all(filePathList.map((file) => import(file)));

export const loadRouteOptions = async (options: MockServiceOptions) => {
  const { mocks, mockDir } = options;
  if (mocks) return mocks;
  const filePathList = fs.readdirSync(mockDir)
    .filter((file) => [".ts", ".js"].includes(path.extname(file)))
    .map((file) => (path.join(process.cwd(), mockDir, file)))

  const routeList = await loadFileList(filePathList);
  routeList.forEach((route) => {
    Object.assign(routeOptions, route.default);
  });
  return routeOptions;
};

export const getRouteByKey = (key: RouteKey) => routeOptions[key];
