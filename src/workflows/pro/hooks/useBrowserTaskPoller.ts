import { useEffect, useState, useCallback } from "react";

export function useBrowserTaskPoller(runId: string) {
    const [activeTask, setActiveTask] = useState<any | null>(null);

    // Poll for tasks
    useEffect(() => {
        if (!runId) return;

        const interval = setInterval(async () => {
            if (activeTask) return; // Process strictly one platform at a time

            const res = await fetch(`/pro/browser-tasks/poll?runId=${runId}`);
            const data = await res.json();

            if (data.task) {
                setActiveTask(data.task);

                // Hand off to Chrome Extension
                window.postMessage(
                    {
                        type: "AIRHORN_DISPATCH_FORM_FILL",
                        browserTaskId: data.task.id,
                        platformName: data.task.payload.platformName || "target",
                        payload: data.task.payload,
                    },
                    "*"
                );
            }
        }, 2000);

        return () => clearInterval(interval);
    }, [runId, activeTask]);

    // Send action to backend and clear current active platform
    const submitAction = useCallback(async (payload: { action: string; [key: string]: any }) => {
        if (!activeTask) return;
        await fetch(`/pro/browser-tasks/${activeTask.id}/action`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
        setActiveTask(null);
    }, [activeTask]);

    // Listen for extension direct completion
    useEffect(() => {
        function onMessage(e: MessageEvent) {
            if (e.data?.type === "AIRHORN_EXTENSION_COMPLETE") {
                submitAction({
                    action: "complete",
                    externalEventUrl: e.data.externalEventUrl,
                });
            }
        }
        window.addEventListener("message", onMessage);
        return () => window.removeEventListener("message", onMessage);
    }, [submitAction]);

    return { activeTask, submitAction };
}
