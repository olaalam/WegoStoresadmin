import { useEffect, useRef } from "react";
import { io } from "socket.io-client";
import useAuthStore from "@/store/useAuthStore";
import { getTenantSocketUrl } from "@/lib/tenantApiUrl";

let socketInstance = null;
let socketBaseUrl = "";
let socketSubdomain = "";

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

    const tenantSocketUrl = getTenantSocketUrl(subdomain);
    if (
      !socketInstance ||
      socketBaseUrl !== tenantSocketUrl ||
      socketSubdomain !== subdomain
    ) {
      socketInstance?.disconnect();
      socketInstance = io(tenantSocketUrl, {
        query: { subdomain },
        auth: { subdomain },
        transports: ["websocket", "polling"],
        reconnection: true,
      });
      socketBaseUrl = tenantSocketUrl;
      socketSubdomain = subdomain;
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
