# 改造为 npm 插件项目

## 背景

当前目录已有完整的 Taro mock 服务插件源码和 TypeScript 编译脚本，但缺少 npm 包清单、标准编译配置及发布入口，无法直接构建、安装或发布。本次仅完成 npm 插件化，不改变 mock 请求处理、路由匹配和服务生命周期逻辑。

## 实施方案

1. **新增 `package.json`**
   - 使用包名 `taro-mock-server-plugin`，初始版本 `0.1.0`，保持 CommonJS。
   - `main`、`types` 和 `exports` 均指向 `dist/index.js` / `dist/index.d.ts`，通过 `files` 仅发布 `dist`。
   - 添加 `build`、`prepack` 脚本；声明 Node.js >= 18。
   - 将 `@tarojs/service` 声明为 Taro 3/4 的 `peerDependencies`，同时作为开发依赖用于编译；添加 `typescript`、`@types/node` 开发依赖并生成锁文件。

2. **统一 TypeScript 构建**
   - 新增 `tsconfig.json`：入口为 `index.ts`，输出 `dist`，生成声明文件，采用 CommonJS、ES2019、Node 模块解析，并启用 `noEmitOnError`。
   - 修改 `build.js`，复用现有 TypeScript 诊断和构建流程，但改为读取 `tsconfig.json`，构建前清理 `dist`，避免配置重复及陈旧产物。

3. **完善包公开类型**
   - 保持 `index.ts` 的默认插件导出不变，仅从 `type.ts` 重导出 `MockServiceOptions`、`MockItem`、`MockItemKey`，让消费者可从包根路径导入配置类型。

4. **补充项目忽略规则**
   - 新增 `.gitignore`，忽略 `node_modules/`、`dist/` 和 npm 打包生成的 `*.tgz`。
   - 使用 `files` 白名单控制发布内容，不额外添加 `.npmignore`、README 或与本次改造无关的功能代码。

## 关键文件

- 新增：`package.json`、`tsconfig.json`、`.gitignore`、`package-lock.json`
- 修改：`build.js`、`index.ts`
- 复用且不改动：`service.ts`、`mocks.ts`、`type.ts`

## 验证

1. 安装依赖并执行 `npm run build`，确认 `dist` 中生成全部 JavaScript 和 `.d.ts` 文件且无 TypeScript 错误。
2. 用临时 Node 脚本加载编译后的默认插件，验证 schema 与 `onBuildComplete` 注册，并通过内联 mock 发请求确认命中路由及未知路由 404。
3. 执行 `npm pack --dry-run`，确认发布包只包含 `package.json` 和 `dist` 必要产物。
4. 实际执行 `npm pack`，在临时目录安装生成的 `.tgz`，验证 CommonJS `require()`、默认插件导出及公开 TypeScript 类型可用；临时验证文件不放入项目。
