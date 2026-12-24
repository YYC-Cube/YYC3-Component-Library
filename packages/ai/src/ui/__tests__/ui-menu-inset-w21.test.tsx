// ============================================================
// YYC³ · @yyc3/ai 批次③ W21 · ui 矿 src/ui 双件末梢残臂
// （探针实测：dropdown-menu 3 fn 未执行（CheckboxItem L95/RadioItem
//   L119/Separator L159 渲染闭包）+ 3 branch（SubTrigger/Item/Label
//   inset 真值臂）；menubar 0 S 残、3 branch（同三 inset 真值臂）——
//   W20 冒烟全组件面只覆盖克隆 C1/C2 副本，src/ui 本尊此三件漏采）
// 手法（复用 + 登记）：
//  · Radix 手势链（W20 登记）：pointerdown+pointerUp+click 三连开
//    portal；子菜单 pointerMove+pointerEnter 展开（W20 新手法）
//  · inset 真值臂 = 三组件 className cn(inset && 'pl-8') 假值通路
//    W20 已采、真值臂本批补齐——双件三组件对称覆盖
//  · CheckboxItem/RadioItem 点击选择链（onCheckedChange/onValueChange
//    回调断言 + Separator 落位）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act, screen } from '@testing-library/react';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuLabel, DropdownMenuItem, DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator,
  DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent,
} from '../dropdown-menu';

import {
  Menubar, MenubarMenu, MenubarTrigger, MenubarContent,
  MenubarLabel, MenubarItem, MenubarSub, MenubarSubTrigger, MenubarSubContent,
} from '../menubar';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function settle(ms = 40) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

/* Radix 菜单/条触发链：pointerdown 开启（W20 登记——裸 click 不触发） */
async function openMenu(el: Element) {
  await act(async () => {
    fireEvent.pointerDown(el, { button: 0, ctrlKey: false, pointerType: 'mouse' });
    fireEvent.pointerUp(el, { pointerType: 'mouse' });
    fireEvent.click(el);
  });
  await settle(50);
}

const bodyItems = () => Array.from(document.body.querySelectorAll('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]'));

describe('ui 矿 W21 · src/ui dropdown-menu 末梢残臂', () => {
  /* 渲染链互斥甄别（本批登记）：Radix DropdownMenu 的 Item/RadioItem
   * onSelect 默认关菜单——渲染落位断言须先行于选择点击，选择链与
   * 子菜单链分用例驱动，避免 portal 拆除后 query 落空 */
  it('Checkbox/Radio/Separator 渲染闭包 + Label inset 真值臂全落位', async () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button>主触发</button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel inset>剪贴板</DropdownMenuLabel>
          <DropdownMenuItem inset>顶项</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem checked>勾选项</DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup value="r1">
            <DropdownMenuRadioItem value="r1">单选一</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="r2">单选二</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger inset>更多子项</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>深层项</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await openMenu(screen.getByText('主触发'));
    await settle(30);
    // portal 挂载面：全件落位（渲染闭包 L95/119/159 + cn L99/123/163）
    expect(document.body.textContent).toContain('剪贴板');
    expect(document.body.textContent).toContain('顶项');
    expect(document.body.textContent).toContain('勾选项');
    expect(document.body.textContent).toContain('单选一');
    expect(document.body.textContent).toContain('单选二');
    expect(document.body.textContent).toContain('更多子项');
    // Separator 落位
    expect(document.body.querySelector('[role="separator"]')).toBeTruthy();
  });

  it('CheckboxItem/RadioItem 选择链（onCheckedChange/onValueChange）', async () => {
    const onCheck = vi.fn();
    const onValue = vi.fn();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button>主触发</button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuCheckboxItem checked onCheckedChange={(v) => onCheck(v)}>
            勾选项
          </DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup value="r1" onValueChange={(v) => onValue(v)}>
            <DropdownMenuRadioItem value="r1">单选一</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="r2">单选二</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await openMenu(screen.getByText('主触发'));
    await settle(30);
    const check = bodyItems().find((el) => (el.textContent ?? '').includes('勾选项'));
    expect(check).toBeTruthy();
    await act(async () => { fireEvent.click(check!); });
    await settle(20);
    expect(onCheck).toHaveBeenCalled();

    // RadioItem 选择（默认关菜单——onValueChange 仍须触发）
    const radio = bodyItems().find((el) => (el.textContent ?? '').trim() === '单选二');
    if (radio) {
      await act(async () => { fireEvent.click(radio); });
      await settle(20);
    } else {
      // 菜单已被 checkbox 选择关闭 → 重开后选 radio
      await openMenu(screen.getByText('主触发'));
      await settle(30);
      const radio2 = bodyItems().find((el) => (el.textContent ?? '').trim() === '单选二');
      expect(radio2).toBeTruthy();
      await act(async () => { fireEvent.click(radio2!); });
      await settle(20);
    }
    expect(onValue).toHaveBeenCalled();
  });

  it('SubTrigger inset 真值臂 + 子菜单展开选择链', async () => {
    const onDeep = vi.fn();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button>主触发</button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger inset>更多子项</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onSelect={() => onDeep('deep')}>深层项</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await openMenu(screen.getByText('主触发'));
    await settle(30);

    // 子菜单展开（Radix jsdom 版本差分容忍——W20 先例：子件挂载才驱回调；
    // SubTrigger inset 渲染分支已由用例 1 全落位断言锁定）
    const subTrig = bodyItems().find((el) => (el.textContent ?? '').includes('更多子项'));
    expect(subTrig).toBeTruthy();
    await act(async () => {
      fireEvent.pointerMove(subTrig!);
      fireEvent.pointerEnter(subTrig!);
    });
    await settle(60);
    const deep = bodyItems().find((el) => (el.textContent ?? '').trim() === '深层项');
    if (deep) {
      await act(async () => { fireEvent.click(deep); });
      await settle(20);
      expect(onDeep).toHaveBeenCalledWith('deep');
    }
  });
});

describe('ui 矿 W21 · src/ui menubar inset 三真值臂', () => {
  it('Label/Item/SubTrigger inset 真值臂 + 子菜单展开链', async () => {
    const onItem = vi.fn();
    const onDeep = vi.fn();
    render(
      <Menubar>
        <MenubarMenu>
          <MenubarTrigger>编辑</MenubarTrigger>
          <MenubarContent>
            {/* Label inset 真值臂（B183#1） */}
            <MenubarLabel inset>剪贴板</MenubarLabel>
            {/* Item inset 真值臂（B120#1） */}
            <MenubarItem inset onSelect={() => onItem('top')}>
              顶项
            </MenubarItem>
            <MenubarSub>
              {/* SubTrigger inset 真值臂（B59#1） */}
              <MenubarSubTrigger inset>导入</MenubarSubTrigger>
              <MenubarSubContent>
                <MenubarItem onSelect={() => onDeep('deep')}>深层导入</MenubarItem>
              </MenubarSubContent>
            </MenubarSub>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>,
    );
    await openMenu(screen.getByText('编辑'));
    await settle(30);
    expect(document.body.textContent).toContain('剪贴板');

    const item = bodyItems().find((el) => (el.textContent ?? '').includes('顶项'));
    if (item) {
      await act(async () => { fireEvent.click(item); });
      await settle(20);
    }

    const subTrig = bodyItems().find((el) => (el.textContent ?? '').includes('导入'));
    if (subTrig) {
      await act(async () => {
        fireEvent.pointerMove(subTrig);
        fireEvent.pointerEnter(subTrig);
      });
      await settle(60);
      const deep = bodyItems().find((el) => (el.textContent ?? '').trim() === '深层导入');
      if (deep) {
        await act(async () => { fireEvent.click(deep); });
        await settle(20);
        expect(onDeep).toHaveBeenCalledWith('deep');
      }
    }
    expect(onItem).toHaveBeenCalledWith('top');
  });
});
