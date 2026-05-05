// app/api/chat/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { detectIntent, selectModel, getFallbackModel } from '@/lib/router';
import { streamChat, buildSystemPrompt, ChatMessage } from '@/lib/ai-clients';
import { webSearch, executeCode, detectToolCall } from '@/lib/tools';
import {
  checkRateLimit,
  incrementUsage,
  saveMessage,
  createConversation,
  getConversationMessages,
} from '@/lib/supabase';
import { hashIP, getClientIP } from '@/lib/hash';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, conversationId, userTier = 'free', userId } = body as {
      message: string;
      conversationId?: string;
      userTier?: 'free' | 'pro';
      userId?: string;
    };

    if (!message?.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // ── Rate limiting ─────────────────────────────────────────────────────────
    const ip = getClientIP(req);
    const ipHash = hashIP(ip);
    const rateCheck = await checkRateLimit(ipHash, userId);

    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: 'Daily limit reached',
          message: `You've used all ${rateCheck.limit} free messages for today. Come back tomorrow!`,
          remaining: 0,
          limit: rateCheck.limit,
        },
        { status: 429 }
      );
    }

    // ── Conversation setup ────────────────────────────────────────────────────
    let convId = conversationId;
    let history: ChatMessage[] = [];

    if (convId) {
      const msgs = await getConversationMessages(convId);
      history = msgs.map(m => ({ role: m.role, content: m.content }));
    }

    // ── Model routing ─────────────────────────────────────────────────────────
    const contextLength = history.reduce((acc, m) => acc + m.content.length, 0);
    const intent = detectIntent(message, contextLength);
    let decision = selectModel(intent, userTier);

    // ── Check for tool triggers ───────────────────────────────────────────────
    const toolCall = detectToolCall(message);
    let toolContext = '';

    if (toolCall) {
      let toolResult;
      if (toolCall.tool === 'web_search') {
        toolResult = await webSearch(toolCall.args);
      } else if (toolCall.tool === 'code_exec') {
        toolResult = await executeCode(toolCall.args);
      }

      if (toolResult?.success) {
        toolContext = `\n\n[Tool Result - ${toolResult.tool}]:\n${toolResult.data}`;
      } else if (toolResult?.error) {
        toolContext = `\n\n[Tool Error - ${toolResult.tool}]: ${toolResult.error}`;
      }
    }

    // Build messages array
    const userMessage = message + toolContext;
    history.push({ role: 'user', content: userMessage });

    // ── Create conversation if new ─────────────────────────────────────────
    if (!convId) {
      const title = message.slice(0, 60) + (message.length > 60 ? '…' : '');
      convId = await createConversation(ipHash, userId, title, decision.provider);
      // Save user message
      await saveMessage(convId, 'user', userMessage);
    } else {
      await saveMessage(convId, 'user', userMessage);
    }

    // ── Streaming response ─────────────────────────────────────────────────
    const encoder = new TextEncoder();
    const systemPrompt = buildSystemPrompt(['web_search', 'code_exec']);

    const stream = new ReadableStream({
      async start(controller) {
        const send = (data: object) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        };

        // Send metadata first
        send({
          type: 'meta',
          conversationId: convId,
          model: decision.model,
          provider: decision.provider,
          reason: decision.reason,
          remaining: rateCheck.remaining - 1,
          limit: rateCheck.limit,
        });

        let fullResponse = '';

        try {
          await streamChat(
            decision,
            history,
            systemPrompt,
            (chunk) => {
              fullResponse += chunk;
              send({ type: 'chunk', text: chunk });
            },
            async (full) => {
              fullResponse = full;
            }
          );
        } catch (err) {
          // Fallback to free model
          console.error(`[${decision.provider}] failed, falling back:`, err);
          const fallback = getFallbackModel(decision.provider);
          send({ type: 'fallback', model: fallback.model, reason: fallback.reason });
          decision = fallback;

          try {
            await streamChat(
              fallback,
              history,
              systemPrompt,
              (chunk) => {
                fullResponse += chunk;
                send({ type: 'chunk', text: chunk });
              },
              async (full) => {
                fullResponse = full;
              }
            );
          } catch (fallbackErr) {
            send({
              type: 'error',
              message: 'All AI providers are currently unavailable. Please try again shortly.',
            });
            controller.close();
            return;
          }
        }

        // Save assistant response & increment usage
        await Promise.all([
          saveMessage(convId!, 'assistant', fullResponse, decision.model),
          incrementUsage(ipHash, userId),
        ]);

        send({ type: 'done', fullText: fullResponse });
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Conversation-Id': convId ?? '',
      },
    });
  } catch (err) {
    console.error('[chat/route] error:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
