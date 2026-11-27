import type { IPluginContext } from "@tarojs/service";
import type { MockServiceOptions } from "./type";
import MockService from "./service";

export type { MockItem, MockItemKey, MockServiceOptions } from "./type";

const onStopService = (Service: MockService) => {
  process.on("exit", Service.stop);
  process.on("SIGINT", () => {
    Service.stop();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    Service.stop();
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
        )
        .default({}),
      mockDir: joi.string().default("mock"),
    });
  });

  let isServerStarted = false;
  ctx.onBuildComplete(() => {
    if (isServerStarted) return;
    const Service = new MockService(ctx, options);
    Service.start();
    isServerStarted = true;

    onStopService(Service);
  });
};
