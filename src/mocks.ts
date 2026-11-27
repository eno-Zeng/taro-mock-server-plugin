import { MockItem, MockItemKey, MockServiceOptions } from "./type";
import fs from "fs";
import path from "path";

class Mocks {
  private mocks: MockItem = {};

  constructor(options: MockServiceOptions) {
    const { mocks, mockDir } = options;
    if (mocks) this.mocks = mocks;
    else this.mocks = Mocks.getMocks(mockDir || "mock");
  }

  // 获取目录下的所有 mock 对象
  static getMocks(mockDir: string) {
    const mocks: MockItem = {};
    fs.readdirSync(mockDir)
      .filter((file) => [".ts", ".js"].includes(path.extname(file)))
      .forEach(async (file) => {
        const filePath = path.join(process.cwd(), mockDir, file);
        if (fs.statSync(filePath).isFile()) {
          const mockItem: MockItem = (await import(filePath)).default;
          Object.assign(mocks, mockItem);
        }
      });
    return mocks;
  }

  getMockByKey(key: MockItemKey) {
    return this.mocks[key];
  }
}

export default Mocks;
