// ============================================================
// YYC³ · @yyc3/lib services/chatbot-service 测试（S3 管理域滚动批·续批 · 2026-12-05）
// 覆盖对象：会话生命周期 + 知识库关键词五臂（商品/产品/订单/会员/帮助·功能）+ 兜底臂 + 单例
// 约定：import 一律走 '../index' 桶；or 分支两臂分开触发（商品 与 产品 各一用例）
// ============================================================
import { describe, it, expect, beforeEach } from 'vitest';
import { AIChatbot, aiChatbot } from '../index';

describe('AIChatbot（知识库关键词客服骨架）', () => {
  let bot: AIChatbot;

  beforeEach(() => {
    bot = new AIChatbot();
  });

  it('createSession：会话结构完整（id 前缀/空历史/context）', () => {
    const s = bot.createSession('user-a');
    expect(s.id).toMatch(/^session_/);
    expect(s.userId).toBe('user-a');
    expect(s.messages).toHaveLength(0);
    expect(s.context).toEqual({});
    expect(s.createdAt).toBeInstanceOf(Date);
  });

  it('sendMessage「商品」臂 → 商品管理知识回复', async () => {
    const s = bot.createSession('user-a');
    const reply = await bot.sendMessage(s.id, '商品怎么添加？');
    expect(reply.role).toBe('assistant');
    expect(reply.content).toContain('商品管理');
    expect(reply.content).toContain('1. 如何添加新商品？');
  });

  it('sendMessage「产品」臂 → 同样命中商品管理（or 分支第二臂）', async () => {
    const s = bot.createSession('user-a');
    const reply = await bot.sendMessage(s.id, '产品价格怎么设置？');
    expect(reply.content).toContain('商品管理');
  });

  it('sendMessage「订单」臂 → 订单管理知识回复', async () => {
    const s = bot.createSession('user-a');
    const reply = await bot.sendMessage(s.id, '订单列表在哪看？');
    expect(reply.content).toContain('订单管理');
    expect(reply.content).toContain('如何查看订单列表？');
  });

  it('sendMessage「会员」臂 → 会员管理知识回复', async () => {
    const s = bot.createSession('user-a');
    const reply = await bot.sendMessage(s.id, '会员充值怎么操作？');
    expect(reply.content).toContain('会员管理');
    expect(reply.content).toContain('如何给会员充值？');
  });

  it('sendMessage「帮助」臂 → 功能菜单', async () => {
    const s = bot.createSession('user-a');
    const reply = await bot.sendMessage(s.id, '帮助');
    expect(reply.content).toContain('我可以帮您解答以下问题');
    expect(reply.content).toContain('4. 系统使用指南');
  });

  it('sendMessage「功能」臂 → 功能菜单（or 分支第二臂）', async () => {
    const s = bot.createSession('user-a');
    const reply = await bot.sendMessage(s.id, '你有什么功能？');
    expect(reply.content).toContain('我可以帮您解答以下问题');
  });

  it('sendMessage 未知输入 → 兜底引导文案', async () => {
    const s = bot.createSession('user-a');
    const reply = await bot.sendMessage(s.id, '今天天气怎么样');
    expect(reply.content).toContain('我没有理解您的问题');
  });

  it('多轮会话：历史按 user→assistant 顺序累积', async () => {
    const s = bot.createSession('user-a');
    await bot.sendMessage(s.id, '会员怎么充值');
    await bot.sendMessage(s.id, '帮助');

    const history = bot.getSession(s.id);
    expect(history).toBeDefined();
    expect(history!.messages).toHaveLength(4);
    expect(history!.messages[0].role).toBe('user');
    expect(history!.messages[0].content).toBe('会员怎么充值');
    expect(history!.messages[1].role).toBe('assistant');
    expect(history!.messages[3].content).toContain('我可以帮您解答以下问题');
    expect(history!.updatedAt.getTime()).toBeGreaterThanOrEqual(history!.createdAt.getTime());
  });

  it('不存在会话 sendMessage 抛「会话不存在」', async () => {
    await expect(bot.sendMessage('session_missing', 'hi')).rejects.toThrow('会话不存在');
  });

  it('getSession 不存在返回 undefined；clearSession 后历史消失且再发消息抛错', async () => {
    const s = bot.createSession('user-a');
    expect(bot.getSession(s.id)).toBeDefined();

    bot.clearSession(s.id);
    expect(bot.getSession(s.id)).toBeUndefined();
    await expect(bot.sendMessage(s.id, 'hi')).rejects.toThrow('会话不存在');
  });

  it('aiChatbot 全局单例可用（AIChatbot 实例）', async () => {
    expect(aiChatbot).toBeInstanceOf(AIChatbot);
    const s = aiChatbot.createSession('user-singleton');
    const reply = await aiChatbot.sendMessage(s.id, '帮助');
    expect(reply.content).toContain('我可以帮您解答以下问题');
    aiChatbot.clearSession(s.id);
  });
});
