/**
 * @file fileSystemStore.test.ts
 * @description 文件系统 store 单元测试 — 文件树增删改复制/剪贴板 copy-cut 粘贴/版本回滚/最近文件/拖放落点/统计
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, filesystem-store, file-tree, version-control
 */

import { describe, it, expect, beforeEach } from "vitest";
import { useFileSystemStore } from "../../stores/fileSystemStore";

// 捕获 mock 文件树初始形态（文件树在 store 内可变，深拷贝供 beforeEach 复位）
const DEFAULT_TREE = JSON.parse(JSON.stringify(useFileSystemStore.getState().fileTree));

describe("fileSystemStore", () => {
  beforeEach(() => {
    // 复位动态态（persist 只落 workspace/recentFiles/expandedFolders；fileTree 可变需整体还原）
    useFileSystemStore.setState({
      fileTree: JSON.parse(JSON.stringify(DEFAULT_TREE)),
      selectedPath: null,
      versions: {},
      openFiles: [],
      clipboard: null,
      searchQuery: "",
      searchResults: [],
      isDragging: false,
      expandedFolders: new Set(["/src", "/src/app"]),
    });
  });

  /* ─── 工作区 ─── */
  describe("工作区", () => {
    it("默认工作区路径就绪且 setWorkspace 可切换", () => {
      const s = useFileSystemStore.getState();
      expect(s.workspace).toBe("~/Documents/YYC3-AI-Code");
      s.setWorkspace("/home/user/proj");
      expect(useFileSystemStore.getState().workspace).toBe("/home/user/proj");
    });

    it("默认文件树含根级 5 项（src + 4 根文件）", () => {
      expect(useFileSystemStore.getState().fileTree).toHaveLength(5);
    });
  });

  /* ─── 选择与展开 ─── */
  describe("选择与展开", () => {
    it("selectFile 文件节点应记选中并推最近", () => {
      useFileSystemStore.getState().selectFile("/src/app/App.tsx");
      const s = useFileSystemStore.getState();
      expect(s.selectedPath).toBe("/src/app/App.tsx");
      expect(s.recentFiles[0].path).toBe("/src/app/App.tsx");
    });

    it("selectFile 文件夹节点只选中不推最近（type 守卫分支）", () => {
      useFileSystemStore.getState().selectFile("/src");
      const s = useFileSystemStore.getState();
      expect(s.selectedPath).toBe("/src");
      expect(s.recentFiles[0].path).not.toBe("/src");
    });

    it("toggleFolder 应在展开/收起间切换（两分支）", () => {
      const s = useFileSystemStore.getState();
      expect(s.expandedFolders.has("/src/app")).toBe(true);
      s.toggleFolder("/src/app");
      expect(useFileSystemStore.getState().expandedFolders.has("/src/app")).toBe(false);
      s.toggleFolder("/src/app");
      expect(useFileSystemStore.getState().expandedFolders.has("/src/app")).toBe(true);
    });
  });

  /* ─── 增删改复制 ─── */
  describe("增删改复制", () => {
    it("createFile 应挂到父文件夹并按扩展名推断语言", () => {
      const s = useFileSystemStore.getState();
      s.createFile("/src/app", "new.ts");
      s.createFile("/src/app", "style.css");
      s.createFile("/src/app", "note.txt");
      const node = useFileSystemStore.getState();
      expect(node.getNode("/src/app/new.ts")?.language).toBe("typescript");
      expect(node.getNode("/src/app/style.css")?.language).toBe("css");
      expect(node.getNode("/src/app/note.txt")?.language).toBe("text");
    });

    it("createFolder 应建空文件夹", () => {
      useFileSystemStore.getState().createFolder("/src/app", "widgets");
      const n = useFileSystemStore.getState().getNode("/src/app/widgets");
      expect(n?.type).toBe("folder");
      expect(n?.children).toEqual([]);
    });

    it("renameNode 应改 name 且 path 尾段同步", () => {
      useFileSystemStore.getState().renameNode("/src/app/routes.ts", "routing.ts");
      const s = useFileSystemStore.getState();
      expect(s.getNode("/src/app/routes.ts")).toBeUndefined();
      const renamed = s.getNode("/src/app/routing.ts");
      expect(renamed?.name).toBe("routing.ts");
    });

    it("deleteNode 应移除并清选中（选中守卫分支）", () => {
      useFileSystemStore.getState().selectFile("/src/app/routes.ts");
      useFileSystemStore.getState().deleteNode("/src/app/routes.ts");
      const s = useFileSystemStore.getState();
      expect(s.getNode("/src/app/routes.ts")).toBeUndefined();
      expect(s.selectedPath).toBeNull();
    });

    it("deleteNode 非选中节点保留选中（守卫分支）", () => {
      useFileSystemStore.getState().selectFile("/src/app/App.tsx");
      useFileSystemStore.getState().deleteNode("/src/app/routes.ts");
      expect(useFileSystemStore.getState().selectedPath).toBe("/src/app/App.tsx");
    });

    it("duplicateFile 应生成 -copy 同扩展名副本", () => {
      useFileSystemStore.getState().duplicateFile("/src/app/routes.ts");
      const copy = useFileSystemStore.getState().getNode("/src/app/routes-copy.ts");
      expect(copy?.type).toBe("file");
      expect(copy?.language).toBe("typescript");
    });

    it("duplicateFile 文件夹/不存在路径应静默返回（守卫分支）", () => {
      const before = useFileSystemStore.getState().getTotalFiles();
      useFileSystemStore.getState().duplicateFile("/src");
      useFileSystemStore.getState().duplicateFile("/ghost.ts");
      expect(useFileSystemStore.getState().getTotalFiles()).toBe(before);
    });
  });

  /* ─── 剪贴板 ─── */
  describe("剪贴板", () => {
    it("copyNode/cutNode 记录动作与路径", () => {
      useFileSystemStore.getState().copyNode("/a.ts");
      expect(useFileSystemStore.getState().clipboard).toEqual({ action: "copy", path: "/a.ts" });
      useFileSystemStore.getState().cutNode("/a.ts");
      expect(useFileSystemStore.getState().clipboard).toEqual({ action: "cut", path: "/a.ts" });
    });

    it("pasteNode 空剪贴板应静默返回（守卫分支）", () => {
      const before = useFileSystemStore.getState().getTotalFiles();
      useFileSystemStore.getState().pasteNode("/src");
      expect(useFileSystemStore.getState().getTotalFiles()).toBe(before);
    });

    it("pasteNode copy 语义应复制保留原件并清剪贴板", () => {
      const s = useFileSystemStore.getState();
      s.copyNode("/src/app/routes.ts");
      s.pasteNode("/src/styles");
      const after = useFileSystemStore.getState();
      expect(after.getNode("/src/styles/routes.ts")).toBeDefined();
      expect(after.getNode("/src/app/routes.ts")).toBeDefined();
      expect(after.clipboard).toBeNull();
    });

    it("pasteNode cut 语义应移动移除原件", () => {
      const s = useFileSystemStore.getState();
      s.cutNode("/src/app/routes.ts");
      s.pasteNode("/src/styles");
      const after = useFileSystemStore.getState();
      expect(after.getNode("/src/styles/routes.ts")).toBeDefined();
      expect(after.getNode("/src/app/routes.ts")).toBeUndefined();
    });
  });

  /* ─── 搜索 ─── */
  describe("搜索", () => {
    it("setSearchQuery 命中应按名称递归匹配（大小写不敏感）", () => {
      useFileSystemStore.getState().setSearchQuery("STORE");
      const results = useFileSystemStore.getState().searchResults;
      const names = results.map((r) => r.name.toLowerCase());
      expect(names).toContain("layoutstore.ts");
      expect(names).toContain("previewstore.ts");
      expect(names).toContain("stores"); // 文件夹名也参与匹配
    });

    it("setSearchQuery 空串清结果（守卫分支）", () => {
      useFileSystemStore.getState().setSearchQuery("store");
      useFileSystemStore.getState().setSearchQuery("");
      const s = useFileSystemStore.getState();
      expect(s.searchQuery).toBe("");
      expect(s.searchResults).toEqual([]);
    });

    it("无命中返回空", () => {
      useFileSystemStore.getState().setSearchQuery("zzz-none");
      expect(useFileSystemStore.getState().searchResults).toEqual([]);
    });
  });

  /* ─── 版本控制 ─── */
  describe("版本控制", () => {
    it("getVersions 首查应惰性生成 3 版历史", () => {
      const versions = useFileSystemStore.getState().getVersions("/src/app/App.tsx");
      expect(versions).toHaveLength(3);
      expect(versions[0].label).toBe("当前");
    });

    it("rollback 已知版本应置新「回滚」版本于顶部", () => {
      const s = useFileSystemStore.getState();
      s.getVersions("/src/app/App.tsx");
      s.rollback("/src/app/App.tsx", "v1");
      const versions = useFileSystemStore.getState().versions["/src/app/App.tsx"];
      expect(versions).toHaveLength(4);
      expect(versions[0].label).toContain("回滚至");
      expect(versions[0].content).toBe("// v1 初始版本");
    });

    it("rollback 未知版本/未知路径静默返回（守卫分支）", () => {
      const s = useFileSystemStore.getState();
      s.getVersions("/src/app/App.tsx");
      s.rollback("/src/app/App.tsx", "v99");
      expect(useFileSystemStore.getState().versions["/src/app/App.tsx"]).toHaveLength(3);
      s.rollback("/ghost.ts", "v1");
      expect(useFileSystemStore.getState().versions["/ghost.ts"]).toBeUndefined();
    });

    it("createVersion 应带 label 缺省「手动保存」并置顶", () => {
      const s = useFileSystemStore.getState();
      s.createVersion("/f.ts");
      s.createVersion("/f.ts", "里程碑");
      const versions = useFileSystemStore.getState().versions["/f.ts"];
      expect(versions[0].label).toBe("里程碑");
      expect(versions[1].label).toBe("手动保存");
    });
  });

  /* ─── 最近文件 ─── */
  describe("最近文件", () => {
    it("默认 3 条且 addRecentFile 去重置顶环窗 20", () => {
      const s = useFileSystemStore.getState();
      expect(s.recentFiles).toHaveLength(3);
      for (let i = 0; i < 22; i++) {
        s.addRecentFile({ path: `/gen/${i}.ts`, name: `${i}.ts`, language: "typescript", openedAt: 1 });
      }
      const recent = useFileSystemStore.getState().recentFiles;
      expect(recent).toHaveLength(20);
      expect(recent[0].path).toBe("/gen/21.ts");
    });

    it("addRecentFile 同路径去重", () => {
      const s = useFileSystemStore.getState();
      s.addRecentFile({ path: "/src/app/App.tsx", name: "App.tsx", openedAt: 2 });
      const recent = useFileSystemStore.getState().recentFiles;
      expect(recent.filter((f) => f.path === "/src/app/App.tsx")).toHaveLength(1);
      expect(recent[0].path).toBe("/src/app/App.tsx");
    });

    it("clearRecentFiles 清空", () => {
      useFileSystemStore.getState().clearRecentFiles();
      expect(useFileSystemStore.getState().recentFiles).toEqual([]);
    });
  });

  /* ─── 拖放 ─── */
  describe("拖放", () => {
    const file = (name: string): File => ({ name, size: 100 }) as File;

    it("setDragging 开关", () => {
      useFileSystemStore.getState().setDragging(true);
      expect(useFileSystemStore.getState().isDragging).toBe(true);
    });

    it("handleDrop 无选中应落 /src 且完成后收拖拽态", () => {
      useFileSystemStore.getState().setDragging(true);
      useFileSystemStore.getState().handleDrop([file("drop.ts")]);
      const s = useFileSystemStore.getState();
      expect(s.getNode("/src/drop.ts")?.type).toBe("file");
      expect(s.isDragging).toBe(false);
    });

    it("handleDrop 选中文件夹应落选中目录（三元分支）", () => {
      useFileSystemStore.getState().selectFile("/src/styles");
      useFileSystemStore.getState().handleDrop([file("drop.css")]);
      expect(useFileSystemStore.getState().getNode("/src/styles/drop.css")).toBeDefined();
    });

    it("handleDrop 选中文件应落其父目录（getParentPath 分支）", () => {
      useFileSystemStore.getState().selectFile("/src/styles/theme.css");
      useFileSystemStore.getState().handleDrop([file("drop2.css")]);
      expect(useFileSystemStore.getState().getNode("/src/styles/drop2.css")).toBeDefined();
    });

    it("handleDrop 语言推断四臂（ts/css/json/text）", () => {
      useFileSystemStore.getState().handleDrop([file("a.ts"), file("b.css"), file("c.json"), file("d.weird")]);
      const s = useFileSystemStore.getState();
      expect(s.getNode("/src/a.ts")?.language).toBe("typescript");
      expect(s.getNode("/src/b.css")?.language).toBe("css");
      expect(s.getNode("/src/c.json")?.language).toBe("json");
      expect(s.getNode("/src/d.weird")?.language).toBe("text");
    });
  });

  /* ─── 辅助统计 ─── */
  describe("辅助统计", () => {
    it("getNode 未知路径返回 undefined", () => {
      expect(useFileSystemStore.getState().getNode("/ghost")).toBeUndefined();
    });

    it("getParentPath 根级路径应回落 /（|| 分支）", () => {
      expect(useFileSystemStore.getState().getParentPath("/README.md")).toBe("/");
      expect(useFileSystemStore.getState().getParentPath("/src/app/App.tsx")).toBe("/src/app");
    });

    it("getTotalFiles 应递归计文件数（不含文件夹）", () => {
      // mock 树：app(2+4+3) + pages(4) + stores(4) + styles(3) + 根(4) = 24
      expect(useFileSystemStore.getState().getTotalFiles()).toBe(24);
    });

    it("getTotalSize 应递归累加文件字节", () => {
      const size = useFileSystemStore.getState().getTotalSize();
      expect(size).toBeGreaterThan(0);
      expect(Number.isFinite(size)).toBe(true);
    });
  });
});
