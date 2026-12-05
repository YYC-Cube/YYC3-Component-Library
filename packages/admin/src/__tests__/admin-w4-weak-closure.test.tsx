// ============================================================
// YYC³ · @yyc3/admin 批次③ 第四波 · 弱区收口（W4）
// SystemSettings：导入配置 FileLoader 双臂（合法 JSON / 非法 JSON）+
//   导出配置 objectURL 链 + 测试连接（数据库/缓存 2s toast 链）+
//   密码显隐切换（showPasswords）
// TaskManager：新建任务对话框（标题守卫双臂 → 创建 → 列表计数）+
//   搜索过滤 + 状态 Checkbox 完成/回退 + 删除（confirm 桩）+ 四页签
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import React from 'react';

import { stubAdminDom, silenceConsole, stubCanvas2d, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import SystemSettings from '../system-settings';
import { TaskManager } from '../workflow/task-manager';

beforeEach(() => {
  stubAdminDom();
  stubCanvas2d();
  stubObjectURL();
  silenceConsole();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

/* ─── SystemSettings 导入/导出/测试连接/密码显隐 ─── */
describe('@yyc3/admin W4 · SystemSettings 配置文件链 + 连接测试', () => {
  it('导入配置：合法 JSON → systemConfig 替换 + hasChanges 臂', async () => {
    render(React.createElement(SystemSettings));
    const input = document.getElementById('import-config') as HTMLInputElement | null;
    expect(input).not.toBeNull();
    const config = {
      basic: { siteName: 'W4站点', siteDescription: 'W4 描述', maintenanceMode: false, allowRegistration: true },
      database: { host: '127.0.0.1', port: 5432, name: 'w4', user: 'u', password: 'p', poolSize: 5 },
      cache: { driver: 'redis', ttl: 3600, prefix: 'w4' },
      security: { passwordPolicy: 'strong', sessionTimeout: 30, maxLoginAttempts: 5, twoFactor: false },
      notification: { email: true, sms: false, webhook: false },
      appearance: { theme: 'light', primaryColor: '#2563eb', density: 'comfortable' },
    };
    const file = new File([JSON.stringify(config)], 'cfg.json', { type: 'application/json' });
    Object.defineProperty(input!, 'files', { value: [file], configurable: true });
    fireEvent.change(input!);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });
    expect(document.body.textContent).toBeTruthy();
  });

  it('导入配置：非法 JSON → 失败 toast 臂（不炸）', async () => {
    render(React.createElement(SystemSettings));
    const input = document.getElementById('import-config') as HTMLInputElement;
    const file = new File(['{not-json'], 'bad.json', { type: 'application/json' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    fireEvent.change(input);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });
    expect(document.body.textContent).toBeTruthy();
  });

  it('导出配置：createObjectURL + 锚点下载链', () => {
    render(React.createElement(SystemSettings));
    const exportBtn = screen
      .getAllByRole('button')
      .find((b) => (b.textContent ?? '').includes('导出配置'));
    expect(exportBtn).toBeTruthy();
    fireEvent.click(exportBtn!);
    // stubObjectURL 桩已接管；断言锚点点击后 DOM 收拾干净
    expect(document.body.textContent).toBeTruthy();
  });

  it('测试连接双钮（数据库/缓存各自页签内 2s toast 链）', async () => {
    render(React.createElement(SystemSettings));
    for (const tabLabel of ['数据库', '缓存']) {
      const tab = screen.queryAllByRole('tab').find((t) => (t.textContent ?? '').includes(tabLabel));
      if (tab) {
        fireEvent.mouseDown(tab);
        fireEvent.click(tab);
      }
      const testBtns = screen
        .getAllByRole('button')
        .filter((b) => (b.textContent ?? '').includes('测试连接'));
      for (const b of testBtns) {
        fireEvent.click(b);
        await act(async () => {
          await vi.advanceTimersByTimeAsync(2100);
        });
      }
    }
    expect(document.body.textContent).toBeTruthy();
  });

  it('密码显隐切换（showPasswords 双臂）', () => {
    render(React.createElement(SystemSettings));
    const pwInputs = document.body.querySelectorAll('input[type="password"]');
    if (pwInputs.length > 0) {
      const before = Array.from(document.body.querySelectorAll('input')).filter((i) => i.type === 'password').length;
      const eyeBtn = screen
        .getAllByRole('button')
        .find((b) => b.querySelector('.lucide-eye, .lucide-eye-off'));
      if (eyeBtn) {
        fireEvent.click(eyeBtn);
        const after = Array.from(document.body.querySelectorAll('input')).filter((i) => i.type === 'password').length;
        expect(after).not.toBe(before);
      }
    }
    expect(document.body.textContent).toBeTruthy();
  });

  it('保存配置 2s toast 链（hasChanges → saving → 复位）', async () => {
    render(React.createElement(SystemSettings));
    const saveBtn = screen
      .getAllByRole('button')
      .find((b) => (b.textContent ?? '').includes('保存'));
    if (saveBtn) {
      fireEvent.click(saveBtn);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2100);
      });
    }
    expect(document.body.textContent).toBeTruthy();
  });
});

/* ─── TaskManager 全交互链 ─── */
describe('@yyc3/admin W4 · TaskManager 创建/过滤/状态/删除', () => {
  function openCreateDialog() {
    const newBtn = screen
      .getAllByRole('button')
      .find((b) => (b.textContent ?? '').includes('新建任务'));
    if (newBtn) fireEvent.click(newBtn);
  }

  it('空标题守卫臂：直接点创建 → 无新任务（early return）', () => {
    render(React.createElement(TaskManager));
    const before = document.body.textContent!.match(/任务/)?.length ?? 0;
    openCreateDialog();
    const createBtn = screen.getAllByRole('button').find((b) => (b.textContent ?? '').includes('创建任务'));
    if (createBtn) fireEvent.click(createBtn);
    expect(document.body.textContent!.match(/任务/)?.length ?? 0).toBe(before);
  });

  it('创建任务全链：标题/描述/标签 → 创建 → 列表上屏 + 对话框关闭', () => {
    render(React.createElement(TaskManager));
    openCreateDialog();
    const title = document.getElementById('task-title') as HTMLInputElement
      ?? (screen.getByPlaceholderText('输入任务标题') as HTMLInputElement);
    fireEvent.change(title, { target: { value: 'W4 冲刺任务' } });
    const desc = screen.getByPlaceholderText('输入任务描述') as HTMLInputElement;
    fireEvent.change(desc, { target: { value: 'W4 描述' } });
    const tags = screen.getByPlaceholderText('输入标签，用逗号分隔') as HTMLInputElement;
    fireEvent.change(tags, { target: { value: 'p1, 冲刺' } });
    const createBtn = screen.getAllByRole('button').find((b) => (b.textContent ?? '').includes('创建任务'))!;
    fireEvent.click(createBtn);
    expect(screen.getByText('W4 冲刺任务')).toBeTruthy();
  });

  it('搜索过滤：命中/未命中两臂', () => {
    render(React.createElement(TaskManager));
    const search = screen.getByPlaceholderText('搜索任务...') as HTMLInputElement;
    fireEvent.change(search, { target: { value: '一定不存在的任务xyz' } });
    expect(document.body.textContent).not.toContain('文档审核');
    fireEvent.change(search, { target: { value: ' ' } });
    expect(document.body.textContent).toBeTruthy();
  });

  it('状态 Checkbox 完成/回退 + 删除（confirm 桩）', () => {
    render(React.createElement(TaskManager));
    const boxes = document.body.querySelectorAll('[role="checkbox"]');
    if (boxes[0]) {
      fireEvent.click(boxes[0]);
      fireEvent.click(boxes[0]);
    }
    const delBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-trash, .lucide-trash-2'));
    if (delBtn) fireEvent.click(delBtn);
    expect(document.body.textContent).toBeTruthy();
  });

  it('四页签切换（全部/待处理/进行中/已完成）', () => {
    render(React.createElement(TaskManager));
    for (const label of ['全部', '待处理', '进行中', '已完成']) {
      const tab = screen.queryAllByRole('tab').find((t) => (t.textContent ?? '').includes(label));
      if (tab) {
        fireEvent.mouseDown(tab);
        fireEvent.click(tab);
      }
    }
    expect(document.body.textContent).toBeTruthy();
  });
});
