import type { IPluginContext } from "@tarojs/service";
import * as helper from "@tarojs/helper";
import joi from "joi";

import type { MockServiceOptions } from "../src/type";
import chalk from "chalk";

type TaroPlugin = (
  ctx: IPluginContext,
  options?: MockServiceOptions,
) => void | Promise<void>;

export type PluginEntry = [plugin: TaroPlugin, options?: MockServiceOptions];
type BuildCompleteHook = () => void | Promise<void>;

export default class SimulationTaroServer {
  private readonly ctx: IPluginContext;
  private readonly pluginEntry: PluginEntry;
  private buildCompleteHooks: BuildCompleteHook | null = null;

  constructor(pluginEntry: PluginEntry) {
    this.ctx = {
      addPluginOptsSchema: (validationParameter?: (joi: joi.Root) => joi.Schema): any => {
        if (!validationParameter) return;
        const schema = validationParameter?.(joi);
        const options = this.pluginEntry[1];
        if (!options) return;
        const { error, value } = schema.validate(options);
        if (error) {
          // console.error(chalk.red("Mock 服务插件选项验证失败"));
          throw error;
        }
        return value;
      },
      onBuildComplete: (hook: BuildCompleteHook) => {
        this.buildCompleteHooks = hook;
      },
      helper,
    } as unknown as IPluginContext;
      this.pluginEntry = pluginEntry;
    }

  async start() {
    const [plugin, options] = this.pluginEntry;
    await plugin(this.ctx, options);
    await this.buildCompleteHooks!();
  }
}