import { useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { queryClientInstance } from "@/lib/query-client";
import { useAuth } from "@/lib/AuthContext";

const REALTIME_ENTITIES = [
  "Consulta",
  "Paciente",
  "Profissional",
  "Pagamento",
  "Servico",
  "Disponibilidade",
  "ComprovanteConsulta",
  "MensagemWhatsApp",
];

function notifyDataChanged(entityName, event) {
  queryClientInstance.invalidateQueries();
  window.dispatchEvent(
    new CustomEvent("base44:realtime", {
      detail: { entityName, event, receivedAt: Date.now() },
    })
  );
}

export default function RealtimeDataSync() {
  const { isAuthenticated, isLoadingAuth, isLoadingPublicSettings } = useAuth();

  useEffect(() => {
    if (isLoadingAuth || isLoadingPublicSettings || !isAuthenticated) return undefined;

    const unsubscribers = [];

    REALTIME_ENTITIES.forEach((entityName) => {
      try {
        const unsubscribe = base44.entities[entityName].subscribe((event) => {
          notifyDataChanged(entityName, event);
        });
        if (typeof unsubscribe === "function") unsubscribers.push(unsubscribe);
      } catch (error) {
        // A user's RLS permissions may not allow subscribing to every entity.
        console.warn(`Realtime subscription unavailable for ${entityName}.`, error);
      }
    });

    const refreshOnReconnect = () => {
      queryClientInstance.invalidateQueries();
      window.dispatchEvent(
        new CustomEvent("base44:realtime", {
          detail: { entityName: "*", event: { type: "refresh" }, receivedAt: Date.now() },
        })
      );
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") refreshOnReconnect();
    };

    window.addEventListener("online", refreshOnReconnect);
    window.addEventListener("focus", refreshOnReconnect);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      window.removeEventListener("online", refreshOnReconnect);
      window.removeEventListener("focus", refreshOnReconnect);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [isAuthenticated, isLoadingAuth, isLoadingPublicSettings]);

  return null;
}
