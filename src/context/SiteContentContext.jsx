import { createContext, useContext, useCallback, useEffect, useMemo, useState } from 'react';
import {
    loadSiteContent,
    saveSiteContent,
    cloneDefault,
    validateImportedContent,
    createEmptyItem,
} from '../data/siteContent';

const SiteContentContext = createContext(null);

export const useSiteContentContext = () => {
    const ctx = useContext(SiteContentContext);
    if (!ctx) throw new Error('useSiteContent must be used within a SiteContentProvider');
    return ctx;
};

export function SiteContentProvider({ children }) {
    const [data, setData] = useState(() => loadSiteContent());
    const [isEditMode, setIsEditMode] = useState(
        () => typeof window !== 'undefined' && window.location.hash === '#edit'
    );

    // 内容变化时自动保存到 localStorage
    useEffect(() => {
        saveSiteContent(data);
    }, [data]);

    const updateMeta = useCallback((patch) => {
        setData((prev) => ({ ...prev, meta: { ...prev.meta, ...patch } }));
    }, []);

    const updateSection = useCallback((sectionId, patch) => {
        setData((prev) => ({
            ...prev,
            sections: prev.sections.map((s) =>
                s.id === sectionId ? { ...s, ...patch, items: patch.items ?? s.items } : s
            ),
        }));
    }, []);

    const addItem = useCallback((sectionId) => {
        const item = createEmptyItem(sectionId);
        setData((prev) => ({
            ...prev,
            sections: prev.sections.map((s) =>
                s.id === sectionId ? { ...s, items: [...s.items, item] } : s
            ),
        }));
        return item;
    }, []);

    const updateItem = useCallback((sectionId, itemId, patch) => {
        setData((prev) => ({
            ...prev,
            sections: prev.sections.map((s) =>
                s.id === sectionId
                    ? {
                          ...s,
                          items: s.items.map((item) =>
                              item.id === itemId ? { ...item, ...patch } : item
                          ),
                      }
                    : s
            ),
        }));
    }, []);

    const deleteItem = useCallback((sectionId, itemId) => {
        setData((prev) => ({
            ...prev,
            sections: prev.sections.map((s) =>
                s.id === sectionId
                    ? { ...s, items: s.items.filter((item) => item.id !== itemId) }
                    : s
            ),
        }));
    }, []);

    const resetAll = useCallback(() => {
        setData(cloneDefault());
    }, []);

    const exportData = useCallback(() => {
        const blob = new Blob([JSON.stringify(data, null, 2)], {
            type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = '个人简介站内容备份.json';
        a.click();
        URL.revokeObjectURL(url);
    }, [data]);

    const importData = useCallback((rawText) => {
        const parsed = validateImportedContent(rawText);
        setData(parsed);
        return parsed;
    }, []);

    const toggleEditMode = useCallback(() => {
        setIsEditMode((prev) => {
            const next = !prev;
            // 同步 URL 锚点，方便刷新后仍保持编辑模式
            if (next) {
                window.location.hash = '#edit';
            } else if (window.location.hash === '#edit') {
                history.replaceState(null, '', window.location.pathname + window.location.search);
            }
            return next;
        });
    }, []);

    const value = useMemo(
        () => ({
            data,
            isEditMode,
            setEditMode: setIsEditMode,
            toggleEditMode,
            updateMeta,
            updateSection,
            addItem,
            updateItem,
            deleteItem,
            resetAll,
            exportData,
            importData,
        }),
        [
            data,
            isEditMode,
            toggleEditMode,
            updateMeta,
            updateSection,
            addItem,
            updateItem,
            deleteItem,
            resetAll,
            exportData,
            importData,
        ]
    );

    return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>;
}
