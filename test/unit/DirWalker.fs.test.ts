import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { DirWalker } from '../../src/DirWalker';

// 実際のファイルシステムを使った基本動作の確認（fs はモックしない）
describe('DirWalker (real filesystem)', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dirwalker-'));
    fs.mkdirSync(path.join(tmpDir, 'sub', 'deep'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'node_modules'));
    fs.writeFileSync(path.join(tmpDir, 'a.txt'), 'a');
    fs.writeFileSync(path.join(tmpDir, 'b.log'), 'b');
    fs.writeFileSync(path.join(tmpDir, 'sub', 'c.ts'), 'c');
    fs.writeFileSync(path.join(tmpDir, 'sub', 'deep', 'd.md'), 'd');
    fs.writeFileSync(path.join(tmpDir, 'node_modules', 'e.js'), 'e');
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  // Given: 入れ子のディレクトリ構成 / When: 除外なしで walk / Then: 全ファイルが相対パスで通知される
  it('should find all files recursively with relative paths', async () => {
    const found: string[] = [];
    const count = await new DirWalker().walk(tmpDir, {}, (rel) => {
      found.push(rel.split(path.sep).join('/'));
    });

    expect(count).toBe(5);
    expect(found.sort()).toEqual(
      ['a.txt', 'b.log', 'node_modules/e.js', 'sub/c.ts', 'sub/deep/d.md'].sort()
    );
  });

  // Given: 除外パターン / When: walk / Then: 除外されたディレクトリと拡張子は通知されない
  it('should honour excludeDirs and excludeExt', async () => {
    const found: string[] = [];
    const count = await new DirWalker().walk(
      tmpDir,
      { excludeDirs: [/node_modules/], excludeExt: [/\.log$/] },
      (rel) => {
        found.push(rel.split(path.sep).join('/'));
      }
    );

    expect(count).toBe(3);
    expect(found.sort()).toEqual(['a.txt', 'sub/c.ts', 'sub/deep/d.md']);
  });

  // Given: 存在しないパス / When: walk / Then: エラーコールバックが呼ばれ 0 件
  it('should report an error for a missing directory', async () => {
    const errors: Error[] = [];
    const count = await new DirWalker().walk(
      path.join(tmpDir, 'missing'),
      {},
      () => undefined,
      (err) => errors.push(err)
    );

    expect(count).toBe(0);
    expect(errors).toHaveLength(1);
  });
});
