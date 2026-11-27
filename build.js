const fs = require("fs");
const path = require("path");
const ts = require("typescript");

const rootDir = __dirname;
const configPath = path.join(rootDir, "tsconfig.json");
const outDir = path.join(rootDir, "dist");
const formatHost = {
  getCanonicalFileName: (fileName) => fileName,
  getCurrentDirectory: ts.sys.getCurrentDirectory,
  getNewLine: () => ts.sys.newLine,
};

const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
if (configFile.error) {
  console.error(
    ts.formatDiagnosticsWithColorAndContext([configFile.error], formatHost),
  );
  process.exit(1);
}

// 从 index.ts 入口出发，自动递归编译其引用的全部模块
const parsedConfig = ts.parseJsonConfigFileContent(
  configFile.config,
  ts.sys,
  rootDir,
  undefined,
  configPath,
);

fs.rmSync(outDir, { recursive: true, force: true });

const program = ts.createProgram(
  parsedConfig.fileNames,
  parsedConfig.options,
);
const preEmitDiagnostics = ts.getPreEmitDiagnostics(program);
const { diagnostics: emitDiagnostics, emittedFiles = [] } = program.emit();
const diagnostics = [
  ...parsedConfig.errors,
  ...preEmitDiagnostics,
  ...emitDiagnostics,
];

if (diagnostics.length > 0) {
  console.error(
    ts.formatDiagnosticsWithColorAndContext(diagnostics, formatHost),
  );
}

if (diagnostics.some((d) => d.category === ts.DiagnosticCategory.Error)) {
  process.exit(1);
}

console.log(
  `编译完成，共输出 ${emittedFiles.length} 个文件到 ${outDir}：\n` +
    emittedFiles.map((file) => `  - ${path.relative(rootDir, file)}`).join("\n"),
);
