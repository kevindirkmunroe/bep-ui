import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';

export function NewWindow({ title, onClose, children, windowDimensions }) {
    const [container, setContainer] = useState(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    useEffect(() => {
        const newWindow = window.open(
            '',
            '',
            windowDimensions || 'width=600,height=400,left=200,top=200'
        );
        if (!newWindow) return;
        newWindow.document.title = title;
        const div = newWindow.document.createElement('div');
        newWindow.document.body.appendChild(div);
        setContainer(div);
        Array.from(document.styleSheets).forEach((styleSheet) => {
            try {
                if (styleSheet.href) {
                    const link = newWindow.document.createElement('link');
                    link.rel = 'stylesheet';
                    link.href = styleSheet.href;
                    newWindow.document.head.appendChild(link);
                } else if (styleSheet.cssRules) {
                    const style = newWindow.document.createElement('style');
                    Array.from(styleSheet.cssRules).forEach((rule) => {
                        style.appendChild(newWindow.document.createTextNode(rule.cssText));
                    });
                    newWindow.document.head.appendChild(style);
                }
            } catch (err) {
                console.warn('[NewWindow] skipped stylesheet:', err);
            }
        });
        const handleBeforeUnload = () => onCloseRef.current?.();
        newWindow.addEventListener('beforeunload', handleBeforeUnload);
        console.log('[NewWindow] setup complete');
        return () => {
            console.log('[NewWindow] cleanup running -> closing popup');
            newWindow.removeEventListener('beforeunload', handleBeforeUnload);
            newWindow.close();
            console.log('[NewWindow] newWindow.closed =', newWindow.closed);
        };
    }, []);
    return container ? createPortal(children, container) : null;
}
