import type { IPluginContext } from "@tarojs/service";
import type { MockServiceOptions } from "./type";
import { DEFAULT_MOCK_SERVICE_OPTIONS } from "./constants";
import { startServe, stopServer } from "./server";

export type {
  MockRouteHandler,
  MockRouteResult,
  MockServiceOptions,
  RouteKey,
  RouteOptions,
} from "./type";

const onStopService = () => {
  process.on("exit", stopServer);
  process.on("SIGINT", () => {
    stopServer();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    stopServer();
    process.exit(0);
  });
};

export default (ctx: IPluginContext, options: MockServiceOptions = {}) => {
  ctx.addPluginOptsSchema((joi) => {
    return joi.object<MockServiceOptions>({
      host: joi.string().default(DEFAULT_MOCK_SERVICE_OPTIONS.host),
      port: joi.number().default(DEFAULT_MOCK_SERVICE_OPTIONS.port),
      mocks: joi.object().pattern(joi.string(), joi.any()),
      mockDir: joi.string().default(DEFAULT_MOCK_SERVICE_OPTIONS.mockDir),
      log: joi.boolean().default(DEFAULT_MOCK_SERVICE_OPTIONS.log),
    });
  });

  ctx.onBuildComplete(async () => {
    await startServe(ctx, options);
    onStopService();
  });
};
