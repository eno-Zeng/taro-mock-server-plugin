import type { IPluginContext } from "@tarojs/service";
import type { MockServiceOptions } from "./type";
import { startServe, stopServer } from "./server";

export type { MockServiceOptions } from "./type"; 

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

export default (ctx: IPluginContext, options: MockServiceOptions) => {
  ctx.addPluginOptsSchema((joi) => {
    return joi.object<MockServiceOptions>({
      host: joi.string().default("localhost"),
      port: joi.number().default(3000),
      mocks: joi
        .object()
        .pattern(
          joi.string(),
          joi.alternatives().try(joi.object(), joi.function()),
        ),
      mockDir: joi.string().default("mock"),
    });
  });


  ctx.onBuildComplete(async () => {
    await startServe(ctx, options);
    onStopService();
  });
};
