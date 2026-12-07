import { useEffect, useRef, useState, useCallback } from 'react';
import { ReaderPresence } from '../types/poetry';

export function usePoemRoomPresence(
  poemId: string | null,
  userId: string,
  displayName: string
) {
  const [readers, setReaders] = useState<ReaderPresence[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (!poemId) {
      setReaders([]);
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    let closedByCleanup = false;
    let ws: WebSocket | null = null;

    try {
      ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (closedByCleanup || !ws) return;
        ws.send(
          JSON.stringify({
            type: 'room:join',
            poemId,
            userId,
            displayName,
            lineIndex: -1,
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'room:presence' && data.poemId === poemId) {
            setReaders(Array.isArray(data.readers) ? data.readers : []);
          }
        } catch {
          // Ignore malformed message
        }
      };
      ws.onerror = () => {
        // Ignore transient WebSocket errors on static hosts or closed tabs
      };
    } catch {
      // Fallback gracefully if WS unavailable
    }

    return () => {
      closedByCleanup = true;
      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
      }
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'room:leave', poemId }));
        ws.close();
      } else if (ws) {
        ws.close();
      }
      wsRef.current = null;
    };
  }, [poemId, userId, displayName]);

  const sendFocus = useCallback((lineIndex: number) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'room:focus', lineIndex }));
    }
  }, []);

  const sendTyping = useCallback((isTyping: boolean, lineIndex: number) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'room:typing', isTyping, lineIndex }));
    }
    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
    }
    if (isTyping) {
      typingTimeoutRef.current = window.setTimeout(() => {
        const activeWs = wsRef.current;
        if (activeWs && activeWs.readyState === WebSocket.OPEN) {
          activeWs.send(JSON.stringify({ type: 'room:typing', isTyping: false, lineIndex }));
        }
      }, 2500);
    }
  }, []);

  return { readers, sendFocus, sendTyping };
}
