import { useEffect, useRef } from "react";
import { io } from "socket.io-client";
import useAuthStore from "@/store/useAuthStore";

const rawApiUrl =
  import.meta.env.VITE_API_URL || "https://wegostores.com/api";
const BASE_URL = /^https?:\/\//i.test(rawApiUrl)
  ? rawApiUrl.replace(/\/api\/?$/, "")
  : `https://${rawApiUrl}`.replace(/\/api\/?$/, "");

let socketInstance = null;

/**
 * Returns and manages a singleton Socket.IO connection for the admin room.
 * Pass an `onEvent` map: { event_name: handler }
 */
export function useSocket(onEvent = {}) {
  const subdomain = useAuthStore((s) => s.subdomain);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!subdomain) return;

    if (!socketInstance) {
      socketInstance = io(BASE_URL, {
        query: { subdomain },
        auth: { subdomain },
        transports: ["websocket", "polling"],
        reconnection: true,
      });
    }

    const sock = socketInstance;

    const handleConnect = () => {
      sock.emit("join_admin", subdomain);
    };

    sock.on("connect", handleConnect);
    if (sock.connected) handleConnect();

    const handlers = Object.entries(onEventRef.current);
    handlers.forEach(([event, fn]) => sock.on(event, fn));

    return () => {
      sock.off("connect", handleConnect);
      handlers.forEach(([event, fn]) => sock.off(event, fn));
    };
  }, [subdomain]);
}
