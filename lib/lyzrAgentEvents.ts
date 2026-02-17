"use client";

import { useState, useEffect, useCallback, useRef } from "react";

/**
 * Types for Lyzr Agent Events WebSocket
 * Based on: https://docs.lyzr.ai/agent-apis/agents/agent%20events
 */

/**
 * Raw event payload from Lyzr WebSocket
 */
export interface LyzrAgentEvent {
  feature: string;
  level: "DEBUG" | "INFO" | "ERROR" | "debug" | "info" | "error";
  status: "in_progress" | "completed" | "failed" | "success";
  message: string;
  timestamp: string;
  event_type: string;
  run_id: string;
  trace_id: string;
  session_id: string;
  model?: string;
  provider?: string;
  log_id: string;
  // Agent info
  agent_name?: string;
  agent_id?: string;
  user_id?: string;
  // Manager Agent thinking events use this field for actual reasoning
  thinking?: string;
  context_type?: string;
  iteration?: number;
  tool_name?: string | null;
  // Memory-related fields
  message_count?: number;
  summary_length?: number;
  summary_exists?: boolean;
}

/**
 * State exposed by the useLyzrAgentEvents hook
 */
export interface AgentActivityState {
  isConnected: boolean;
  events: LyzrAgentEvent[];
  thinkingEvents: LyzrAgentEvent[];
  lastThinkingMessage: string | null;
  activeAgentId: string | null;
  activeAgentName: string | null;
  isProcessing: boolean;
}

/**
 * Check if event is a "thinking" event
 *
 * We want to capture ALL events that contain agent reasoning/thinking:
 * - thinking_log events with thinking field (Manager Agent reasoning)
 * - tool_calling events (decisions about which tools/agents to call)
 * - tool_result events (reasoning about results)
 * - Any event with substantive message content
 */
function isThinkingEvent(event: LyzrAgentEvent): boolean {
  // Check for "thinking" field (Manager Agent reasoning)
  if (event.thinking && event.thinking.trim().length > 3) {
    return true;
  }

  // Check for thinking_log event type
  if (event.event_type === "thinking_log") {
    return true;
  }

  // Tool calling events (these show agent decision-making)
  if (
    event.event_type === "tool_calling" ||
    event.event_type === "tool_calling_iteration" ||
    event.feature === "tool_calling"
  ) {
    // Only include if has substantive message or thinking
    if (event.message && event.message.trim().length > 3) {
      return true;
    }
  }

  // Tool result events with context_type
  if (event.context_type === "tool_result" && event.message && event.message.trim().length > 3) {
    return true;
  }

  // Explicit thinking event types
  if (
    event.event_type === "thinking" ||
    event.event_type === "manager_thought" ||
    event.event_type === "agent_reasoning"
  ) {
    return true;
  }

  // Feature includes thinking
  if (event.feature?.toLowerCase().includes("thinking")) {
    return true;
  }

  return false;
}

/**
 * Hook to subscribe to Lyzr Agent Events via SSE
 *
 * Connects to /api/agent-events which streams Lyzr events. API key stays on server.
 * EventSource auto-reconnects when the stream ends (e.g. serverless timeout).
 *
 * @param sessionId - The Lyzr session ID (from agent response)
 * @returns Agent activity state and control functions
 */
export function useLyzrAgentEvents(
  sessionId: string | null
): AgentActivityState & {
  reset: () => void;
  setProcessing: (processing: boolean) => void;
} {
  const [isConnected, setIsConnected] = useState(false);
  const [events, setEvents] = useState<LyzrAgentEvent[]>([]);
  const [thinkingEvents, setThinkingEvents] = useState<LyzrAgentEvent[]>([]);
  const [lastThinkingMessage, setLastThinkingMessage] = useState<string | null>(null);
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);
  const [activeAgentName, setActiveAgentName] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const eventSourceRef = useRef<EventSource | null>(null);
  const isProcessingRef = useRef(false);

  /**
   * Reset all state
   */
  const reset = useCallback(() => {
    console.log("🧹 Resetting agent events state");
    setEvents([]);
    setThinkingEvents([]);
    setLastThinkingMessage(null);
    setActiveAgentId(null);
    setActiveAgentName(null);
    setIsProcessing(false);

    if (eventSourceRef.current) {
      console.log("🔌 Closing SSE connection");
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setIsConnected(false);
  }, []);

  /**
   * Set processing state (called when user sends a message)
   */
  const setProcessingState = useCallback((processing: boolean) => {
    setIsProcessing(processing);
    isProcessingRef.current = processing;

    if (!processing) {
      setActiveAgentId(null);
      setActiveAgentName(null);
    }
  }, []);

  /**
   * Handle incoming SSE message (Lyzr event or control message)
   */
  const handleMessage = useCallback((data: string) => {
    try {
      const parsed = JSON.parse(data);

      // Control messages from our API route
      if (parsed.type === "connected") {
        return;
      }
      if (parsed.type === "error") {
        console.error("Agent events error:", parsed.error);
        return;
      }

      const event = parsed as LyzrAgentEvent;

      // Log event for debugging
      console.log("📨 Lyzr Event:", {
        event_type: event.event_type,
        feature: event.feature,
        status: event.status,
        agent_id: event.agent_id,
        agent_name: event.agent_name,
        message: event.message?.substring(0, 100),
      });

      // Add to events list (keep last 100 events)
      setEvents((prev) => [...prev.slice(-99), event]);

      // Track active agent
      if (event.agent_id) {
        setActiveAgentId(event.agent_id);
      }
      if (event.agent_name) {
        setActiveAgentName(event.agent_name);
      }

      // Check if it's a thinking event
      const isThinking = isThinkingEvent(event);
      if (isThinking) {
        const thinkingContent = event.thinking || event.message;
        console.log("🧠 Thinking Event:", thinkingContent);
        setThinkingEvents((prev) => [...prev.slice(-19), event]);
        if (thinkingContent) {
          setLastThinkingMessage(thinkingContent);
        }
      }

      if (event.thinking && event.thinking.length > 5) {
        setLastThinkingMessage(event.thinking);
      }

      // Check for completion
      if (event.status === "completed" && event.event_type === "llm_generation") {
        setIsProcessing(false);
      }
    } catch (error) {
      console.error("Error parsing SSE message:", error, data);
    }
  }, []);

  /**
   * Connect to agent events via SSE
   * API route connects to Lyzr WebSocket and streams events. API key never reaches browser.
   */
  const connect = useCallback(() => {
    if (!sessionId || typeof window === "undefined") {
      return;
    }

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    const url = `/api/agent-events?session_id=${encodeURIComponent(sessionId)}`;
    const es = new EventSource(url);
    eventSourceRef.current = es;

    es.onopen = () => {
      console.log("✅ Agent events SSE connected");
      setIsConnected(true);
    };

    es.onmessage = (e) => {
      handleMessage(e.data);
    };

    es.onerror = () => {
      // EventSource closes on error; it will auto-reconnect by default
      setIsConnected(false);
      if (!es.readyState || es.readyState === EventSource.CLOSED) {
        eventSourceRef.current = null;
      }
    };
  }, [sessionId, handleMessage]);

  useEffect(() => {
    if (!sessionId || !isProcessing) {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      setIsConnected(false);
      return;
    }

    console.log("🔄 Session ID changed, connecting via SSE...");
    const timeoutId = setTimeout(connect, 100);

    return () => {
      clearTimeout(timeoutId);
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [sessionId, connect, isProcessing]);

  return {
    isConnected,
    events,
    thinkingEvents,
    lastThinkingMessage,
    activeAgentId,
    activeAgentName,
    isProcessing,
    reset,
    setProcessing: setProcessingState,
  };
}
