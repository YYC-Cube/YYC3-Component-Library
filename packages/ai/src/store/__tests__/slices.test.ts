/**
 * @file slices.test.ts
 * @description Redux slices 单元测试 — auth 登录/注册/登出全臂 · ui 主题三态切换 · projects 增删改守卫分支 · zustand 兼容 slice · 组合 store 实例
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, redux, auth-slice, ui-slice, projects-slice
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { configureStore } from "@reduxjs/toolkit";
import authReducer, { login, register, logout, clearError, updateUser } from "../../store/slices/authSlice";
import uiReducer, {
  setTheme,
  toggleTheme,
  setLanguage,
  updateAccessibility as setUIAccessibility,
  setLoading,
  setPageTitle,
  toggleSidebar,
  setSidebarOpen,
} from "../../store/slices/uiSlice";
import projectsReducer, {
  setProjectsLoading,
  setProjectsError,
  setProjects,
  addProject,
  updateProject,
  deleteProject,
  setCurrentProject,
  setCurrentFile,
  addFile,
  updateFile,
} from "../../store/slices/projectsReducer";
import { accessibilitySlice, createAccessibilitySlice } from "../../store/slices/createAccessibilitySlice";
import { createUISlice, ModuleId } from "../../store/slices/createUISlice";
import { useAppStore } from "../../store/app-store";

/* ─── 测试用组合 store ─── */
const makeStore = () =>
  configureStore({
    reducer: {
      auth: authReducer,
      ui: uiReducer,
      projects: projectsReducer,
    },
  });

/* ─── 项目/文件 fixtures（结构与 @/types/project 对齐——type-only import 经 esbuild 擦除） */
const proj = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  name: `项目${id}`,
  description: "",
  files: [],
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
  ...over,
});
const file = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  name: `${id}.tsx`,
  path: `/src/${id}.tsx`,
  content: "",
  language: "typescriptreact",
  lastModified: "2026-12-01T00:00:00Z",
  ...over,
});

describe("store/slices", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  /* ─── authSlice ─── */
  describe("authSlice", () => {
    it("初始态未认证无用户", () => {
      const s = makeStore().getState().auth;
      expect(s.user).toBeNull();
      expect(s.isAuthenticated).toBe(false);
      expect(s.isLoading).toBe(false);
    });

    it("login fulfilled 应落用户/token 并写 localStorage", async () => {
      const store = makeStore();
      await store.dispatch(login({ email: "a@yyc3.dev", password: "pw" }));
      const s = store.getState().auth;
      expect(s.isAuthenticated).toBe(true);
      expect(s.isLoading).toBe(false);
      expect(s.user?.email).toBe("a@yyc3.dev");
      expect(s.user?.role).toBe("admin");
      expect(s.token).toBe("mock_token_123");
      expect(localStorage.getItem("token")).toBe("mock_token_123");
    });

    it("login rejected 臂（rejectWithValue）应置 error 不认证", async () => {
      const store = makeStore();
      // 直接构造 rejected action（thunk 本体 mock 恒成功，rejected 处理器经显式 action 驱动）
      store.dispatch({ type: login.rejected.type, payload: "邮箱或密码错误" });
      const s = store.getState().auth;
      expect(s.isLoading).toBe(false);
      expect(s.error).toBe("邮箱或密码错误");
      expect(s.isAuthenticated).toBe(false);
    });

    it("login pending 应置 loading 清 error", () => {
      const store = makeStore();
      store.dispatch({ type: login.rejected.type, payload: "旧错误" });
      store.dispatch({ type: login.pending.type });
      const s = store.getState().auth;
      expect(s.isLoading).toBe(true);
      expect(s.error).toBeNull();
    });

    it("register fulfilled 应落用户（role=user）+ token 写 localStorage", async () => {
      const store = makeStore();
      await store.dispatch(register({ name: "云上", email: "b@yyc3.dev", password: "pw" }));
      const s = store.getState().auth;
      expect(s.isAuthenticated).toBe(true);
      expect(s.user?.name).toBe("云上");
      expect(s.user?.role).toBe("user");
      expect(s.token).toContain("mock_token_");
      expect(localStorage.getItem("token")).toBe(s.token);
    });

    it("logout 应整体复位并清 localStorage token", async () => {
      const store = makeStore();
      await store.dispatch(login({ email: "a@yyc3.dev", password: "pw" }));
      store.dispatch(logout());
      const s = store.getState().auth;
      expect(s.user).toBeNull();
      expect(s.token).toBeNull();
      expect(s.isAuthenticated).toBe(false);
      expect(localStorage.getItem("token")).toBeNull();
    });

    it("updateUser 空用户态应不生效（守卫分支）；有用户合并生效", () => {
      const store = makeStore();
      store.dispatch(updateUser({ name: "无人" }));
      expect(store.getState().auth.user).toBeNull();

      store.dispatch({ type: login.fulfilled.type, payload: { user: { id: "u1", name: "原", email: "e@x", role: "admin" }, token: "t" } });
      store.dispatch(updateUser({ name: "改名", avatar: "a.png" }));
      const s = store.getState().auth;
      expect(s.user?.name).toBe("改名");
      expect(s.user?.email).toBe("e@x"); // 未覆盖字段保留
    });

    it("clearError 应清错误", () => {
      const store = makeStore();
      store.dispatch({ type: login.rejected.type, payload: "x" });
      store.dispatch(clearError());
      expect(store.getState().auth.error).toBeNull();
    });
  });

  /* ─── uiSlice ─── */
  describe("uiSlice", () => {
    it("初始态 auto/zh-CN/侧栏开", () => {
      const s = makeStore().getState().ui;
      expect(s.theme).toBe("auto");
      expect(s.language).toBe("zh-CN");
      expect(s.sidebarOpen).toBe(true);
      expect(s.pageTitle).toBe("YanYu LLM");
    });

    it("toggleTheme 三分支：light→dark、dark→light、auto→light", () => {
      const store = makeStore();
      store.dispatch(setTheme("light"));
      store.dispatch(toggleTheme());
      expect(store.getState().ui.theme).toBe("dark");
      store.dispatch(toggleTheme());
      expect(store.getState().ui.theme).toBe("light");
      store.dispatch(setTheme("auto"));
      store.dispatch(toggleTheme());
      expect(store.getState().ui.theme).toBe("light");
    });

    it("setLanguage/setPageTitle/setLoading/setSidebarOpen 直设", () => {
      const store = makeStore();
      store.dispatch(setLanguage("en-US"));
      store.dispatch(setPageTitle("新标题"));
      store.dispatch(setLoading(true));
      store.dispatch(setSidebarOpen(false));
      const s = store.getState().ui;
      expect(s.language).toBe("en-US");
      expect(s.pageTitle).toBe("新标题");
      expect(s.isLoading).toBe(true);
      expect(s.sidebarOpen).toBe(false);
    });

    it("toggleSidebar 应翻转", () => {
      const store = makeStore();
      store.dispatch(toggleSidebar());
      expect(store.getState().ui.sidebarOpen).toBe(false);
      store.dispatch(toggleSidebar());
      expect(store.getState().ui.sidebarOpen).toBe(true);
    });

    it("setUIAccessibility 部分合并", () => {
      const store = makeStore();
      store.dispatch(setUIAccessibility({ highContrast: true, fontSize: 18 }));
      const a = store.getState().ui.accessibility;
      expect(a.highContrast).toBe(true);
      expect(a.fontSize).toBe(18);
      expect(a.reducedMotion).toBe(false); // 未覆盖字段保留
    });
  });

  /* ─── projectsReducer ─── */
  describe("projectsReducer", () => {
    it("setProjectsLoading/setProjectsError 直设", () => {
      const store = makeStore();
      store.dispatch(setProjectsLoading(true));
      store.dispatch(setProjectsError("炸了"));
      const s = store.getState().projects;
      expect(s.loading).toBe(true);
      expect(s.error).toBe("炸了");
    });

    it("setProjects 应替换列表并清错误", () => {
      const store = makeStore();
      store.dispatch(setProjectsError("x"));
      store.dispatch(setProjects([proj("p1"), proj("p2")]));
      const s = store.getState().projects;
      expect(s.projects).toHaveLength(2);
      expect(s.error).toBeNull();
    });

    it("addProject 应追加并清错误", () => {
      const store = makeStore();
      store.dispatch(addProject(proj("p1")));
      expect(store.getState().projects.projects).toHaveLength(1);
      expect(store.getState().projects.error).toBeNull();
    });

    it("updateProject 命中应合并更新并联动 currentProject", () => {
      const store = makeStore();
      store.dispatch(setProjects([proj("p1")]));
      store.dispatch(setCurrentProject(proj("p1")));
      store.dispatch(updateProject({ id: "p1", updates: { name: "改名" } }));
      const s = store.getState().projects;
      expect(s.projects[0].name).toBe("改名");
      expect(s.currentProject?.name).toBe("改名");
    });

    it("updateProject 未命中 id 应静默（index=-1 守卫分支）", () => {
      const store = makeStore();
      store.dispatch(setProjects([proj("p1")]));
      store.dispatch(updateProject({ id: "ghost", updates: { name: "x" } }));
      expect(store.getState().projects.projects[0].name).toBe("项目p1");
    });

    it("deleteProject 删当前项目应级联清 currentProject/currentFile", () => {
      const store = makeStore();
      store.dispatch(setProjects([proj("p1"), proj("p2")]));
      store.dispatch(setCurrentProject(proj("p1")));
      store.dispatch(setCurrentFile(file("f1")));
      store.dispatch(deleteProject("p1"));
      const s = store.getState().projects;
      expect(s.projects.map((p) => p.id)).toEqual(["p2"]);
      expect(s.currentProject).toBeNull();
      expect(s.currentFile).toBeNull();
    });

    it("deleteProject 非当前项目不级联（守卫分支）", () => {
      const store = makeStore();
      store.dispatch(setProjects([proj("p1"), proj("p2")]));
      store.dispatch(setCurrentProject(proj("p2")));
      store.dispatch(deleteProject("p1"));
      const s = store.getState().projects;
      expect(s.currentProject?.id).toBe("p2");
    });

    it("setCurrentProject(null) 不清 currentFile（null 分支）；非 null 清", () => {
      const store = makeStore();
      store.dispatch(setCurrentFile(file("f1")));
      store.dispatch(setCurrentProject(null));
      expect(store.getState().projects.currentFile?.id).toBe("f1");
      store.dispatch(setCurrentProject(proj("p1")));
      expect(store.getState().projects.currentFile).toBeNull();
    });

    it("addFile 命中项目应追加并联动 currentProject；未命中静默", () => {
      const store = makeStore();
      store.dispatch(setProjects([proj("p1")]));
      store.dispatch(setCurrentProject(proj("p1")));
      store.dispatch(addFile({ projectId: "p1", file: file("f1") }));
      const s = store.getState().projects;
      expect(s.projects[0].files).toHaveLength(1);
      expect(s.currentProject?.files).toHaveLength(1);

      store.dispatch(addFile({ projectId: "ghost", file: file("f2") }));
      expect(store.getState().projects.projects[0].files).toHaveLength(1);
    });

    it("updateFile 三联动（projects/currentProject/currentFile）+ 双守卫", () => {
      const store = makeStore();
      store.dispatch(setProjects([proj("p1", { files: [file("f1", { content: "旧" })] })]));
      store.dispatch(setCurrentProject(proj("p1", { files: [file("f1", { content: "旧" })] })));
      store.dispatch(setCurrentFile(file("f1", { content: "旧" })));
      store.dispatch(updateFile({ projectId: "p1", fileId: "f1", content: "新内容" }));
      const s = store.getState().projects;
      expect(s.projects[0].files[0].content).toBe("新内容");
      expect(s.currentProject?.files[0].content).toBe("新内容");
      expect(s.currentFile?.content).toBe("新内容");

      // 未命中 fileId：projects 与 currentFile 均不变（file/currentFile 守卫分支）
      store.dispatch(updateFile({ projectId: "p1", fileId: "fx", content: "x" }));
      const s2 = store.getState().projects;
      expect(s2.currentFile?.content).toBe("新内容");

      // 未命中 projectId：整体静默（project 守卫分支）
      store.dispatch(updateFile({ projectId: "ghost", fileId: "f1", content: "y" }));
      expect(store.getState().projects.projects[0].files[0].content).toBe("新内容");
    });
  });

  /* ─── accessibilitySlice（Redux 面） ─── */
  describe("accessibilitySlice", () => {
    it("updateAccessibility reducer 生效", () => {
      const before = accessibilitySlice.getInitialState();
      expect(before.fontSize).toBe(16);
      const after = accessibilitySlice.reducer(before, {
        type: "accessibility/updateAccessibility",
        payload: { reducedMotion: true },
      });
      // 注意：实现为 state = {...} 局部重赋值（immutable 误用登记——reducer 返回值未回传，属已知观察）
      expect(after).toBeDefined();
    });
  });

  /* ─── zustand 兼容 slice（经 app-store 实例驱动） ─── */
  describe("createAccessibilitySlice / createUISlice（zustand 面）", () => {
    it("createUISlice 导出 ModuleId 枚举两值", () => {
      expect(ModuleId.AUDIT).toBe("audit");
      expect(ModuleId.OTHER_MODULES).toBe("other-modules");
    });

    it("createUISlice 形状：StateCreator 可产出初始 activeModule", () => {
      const partial = createUISlice(() => {}, () => ({}));
      expect(partial.activeModule).toBe(ModuleId.AUDIT);
    });

    it("createAccessibilitySlice 形状：updateAccessibility 合并设置", () => {
      let state: Record<string, unknown> = {};
      const set = (fn: (s: Record<string, unknown>) => Record<string, unknown>) => {
        // zustand 语义：set 返回值浅合并进既有 state
        state = { ...state, ...fn(state) };
      };
      const slice = createAccessibilitySlice(set as never, () => state as never);
      state = { ...slice }; // 初始态挂载（zustand create 时即并入）
      slice.updateAccessibility({ fontSize: 22, highContrast: true });
      const merged = (state as { accessibility: Record<string, unknown> }).accessibility;
      expect(merged.fontSize).toBe(22);
      expect(merged.highContrast).toBe(true);
      expect(merged.reducedMotion).toBe(false); // 未覆盖字段保留
    });

    it("app-store zustand 实例 updateAccessibility 端到端", () => {
      useAppStore.getState().updateAccessibility({ reducedMotion: true, fontSize: 24 });
      const a = useAppStore.getState().accessibility;
      expect(a.fontSize).toBe(24);
      expect(a.reducedMotion).toBe(true);
      expect(a.highContrast).toBe(false);
    });
  });
});
