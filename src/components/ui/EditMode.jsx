import { useEffect, useRef, useState } from 'react';
import { useSiteContent } from '../../hooks/useSiteContent';
import { compressImageFile } from '../../utils/imageCompress';
import '../../styles/EditMode.scss';

/**
 * EditMode — 网页内编辑模式
 * 入口：右下角"编辑"按钮 或 网址加 #edit。
 * 功能：修改姓名/副标题、增删改各板块条目、上传照片、导出/导入/重置内容。
 */
const EditMode = () => {
    const {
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
    } = useSiteContent();

    const [openSections, setOpenSections] = useState(() => new Set());
    const importRef = useRef(null);
    const itemRefs = useRef({});
    const [message, setMessage] = useState('');
    const [pendingItemId, setPendingItemId] = useState(null);

    const flashMessage = (text) => {
        setMessage(text);
        setTimeout(() => setMessage(''), 3000);
    };

    const toggleSection = (id) => {
        setOpenSections((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    useEffect(() => {
        if (!pendingItemId) return;
        const frame = requestAnimationFrame(() => {
            itemRefs.current[pendingItemId]?.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
            });
            setPendingItemId(null);
        });
        return () => cancelAnimationFrame(frame);
    }, [pendingItemId]);

    const handleAddItem = (sectionId) => {
        const item = addItem(sectionId);
        setOpenSections((prev) => new Set(prev).add(sectionId));
        setPendingItemId(item.id);
    };

    const handleBodyWheel = (event) => {
        if (event.ctrlKey) return;
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.scrollTop += event.deltaY;
    };

    const stopBodyTouchPropagation = (event) => {
        event.stopPropagation();
    };

    const handleImage = async (e, sectionId, itemId) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const dataUrl = await compressImageFile(file);
            updateItem(sectionId, itemId, { image: dataUrl });
            flashMessage('照片已上传并压缩保存');
        } catch (err) {
            flashMessage(`照片上传失败：${err.message}`);
        }
        e.target.value = '';
    };

    const handleImport = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                importData(reader.result);
                flashMessage('导入成功');
            } catch (err) {
                flashMessage(`导入失败：${err.message}`);
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    const handleReset = () => {
        if (window.confirm('确定恢复默认占位内容吗？当前编辑内容将被覆盖（建议先导出备份）。')) {
            resetAll();
            flashMessage('已恢复默认内容');
        }
    };

    return (
        <>
            {/* 常驻编辑按钮（平时几乎无感，点击进入编辑模式） */}
            <button
                type="button"
                className={`edit-mode-toggle ${isEditMode ? 'active' : ''}`}
                onClick={toggleEditMode}
                title={isEditMode ? '退出编辑模式' : '进入编辑模式'}
            >
                {isEditMode ? '✎ 退出编辑' : '✎ 编辑'}
            </button>

            {isEditMode && (
                <div className="edit-mode-panel" role="dialog" aria-label="编辑模式">
                    <div className="edit-mode-header">
                        <h2>编辑模式</h2>
                        <span className="edit-mode-hint">内容仅保存在本机浏览器，建议定期导出备份</span>
                    </div>

                    {message && <div className="edit-mode-message">{message}</div>}

                    <div
                        className="edit-mode-body"
                        onWheel={handleBodyWheel}
                        onTouchMove={stopBodyTouchPropagation}
                    >
                        {/* 站点信息 */}
                        <section className="edit-section">
                            <h3>站点信息</h3>
                            <label className="edit-field">
                                <span>姓名 / 称呼</span>
                                <input
                                    type="text"
                                    value={data.meta.name || ''}
                                    onChange={(e) => updateMeta({ name: e.target.value })}
                                    placeholder="我的名字"
                                />
                            </label>
                            <label className="edit-field">
                                <span>副标题</span>
                                <input
                                    type="text"
                                    value={data.meta.subtitle || ''}
                                    onChange={(e) => updateMeta({ subtitle: e.target.value })}
                                    placeholder="欢迎来到我的个人空间"
                                />
                            </label>
                        </section>

                        {/* 各板块条目 */}
                        {data.sections.map((section) => {
                            const isOpen = openSections.has(section.id);
                            return (
                                <section className="edit-section" key={section.id}>
                                    <div className="edit-section-header">
                                        <span className="edit-section-icon">{section.icon}</span>
                                        <input
                                            type="text"
                                            value={section.title}
                                            onClick={(e) => e.stopPropagation()}
                                            onChange={(e) =>
                                                updateSection(section.id, { title: e.target.value })
                                            }
                                            className="edit-section-title-input"
                                        />
                                        <button
                                            type="button"
                                            className="edit-section-add"
                                            onClick={() => handleAddItem(section.id)}
                                        >
                                            + 添加卡片
                                        </button>
                                        <button
                                            type="button"
                                            className="edit-section-toggle"
                                            onClick={() => toggleSection(section.id)}
                                            aria-expanded={isOpen}
                                            aria-label={isOpen ? `收起${section.title}` : `展开${section.title}`}
                                        >
                                            <span className="edit-section-arrow">{isOpen ? '▾' : '▸'}</span>
                                        </button>
                                    </div>

                                    {isOpen && (
                                        <div className="edit-items">
                                            {section.items.map((item) => (
                                                <div
                                                    className="edit-item"
                                                    key={item.id}
                                                    ref={(element) => {
                                                        if (element) itemRefs.current[item.id] = element;
                                                        else delete itemRefs.current[item.id];
                                                    }}
                                                >
                                                    <div className="edit-item-head">
                                                        <strong>{item.title || '未命名条目'}</strong>
                                                        <button
                                                            type="button"
                                                            className="edit-danger-btn"
                                                            onClick={() => {
                                                                if (
                                                                    window.confirm(
                                                                        `确定删除条目“${item.title}”吗？`
                                                                    )
                                                                ) {
                                                                    deleteItem(section.id, item.id);
                                                                }
                                                            }}
                                                        >
                                                            删除
                                                        </button>
                                                    </div>
                                                    <label className="edit-field">
                                                        <span>标题</span>
                                                        <input
                                                            type="text"
                                                            value={item.title}
                                                            onChange={(e) =>
                                                                updateItem(section.id, item.id, {
                                                                    title: e.target.value,
                                                                })
                                                            }
                                                        />
                                                    </label>
                                                    <label className="edit-field">
                                                        <span>介绍文字</span>
                                                        <textarea
                                                            rows={4}
                                                            value={item.description}
                                                            onChange={(e) =>
                                                                updateItem(section.id, item.id, {
                                                                    description: e.target.value,
                                                                })
                                                            }
                                                        />
                                                    </label>
                                                    <div className="edit-image-row">
                                                        {item.image ? (
                                                            <div className="edit-image-preview">
                                                                <img src={item.image} alt={item.title} />
                                                                <button
                                                                    type="button"
                                                                    className="edit-danger-btn"
                                                                    onClick={() =>
                                                                        updateItem(section.id, item.id, {
                                                                            image: '',
                                                                        })
                                                                    }
                                                                >
                                                                    移除照片
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <span className="edit-no-image">暂无照片</span>
                                                        )}
                                                        <label className="edit-upload-btn">
                                                            上传照片
                                                            <input
                                                                type="file"
                                                                accept="image/*"
                                                                onChange={(e) =>
                                                                    handleImage(
                                                                        e,
                                                                        section.id,
                                                                        item.id
                                                                    )
                                                                }
                                                            />
                                                        </label>
                                                    </div>
                                                </div>
                                            ))}
                                            {section.items.length === 0 && (
                                                <p className="edit-empty-state">还没有卡片，点击上方“添加卡片”开始编辑。</p>
                                            )}
                                        </div>
                                    )}
                                </section>
                            );
                        })}
                    </div>

                    <div className="edit-mode-footer">
                        <button type="button" onClick={exportData} className="edit-action-btn">
                            导出数据
                        </button>
                        <button
                            type="button"
                            onClick={() => importRef.current?.click()}
                            className="edit-action-btn"
                        >
                            导入数据
                        </button>
                        <input
                            ref={importRef}
                            type="file"
                            accept="application/json,.json"
                            onChange={handleImport}
                            hidden
                        />
                        <button type="button" onClick={handleReset} className="edit-action-btn danger">
                            恢复默认
                        </button>
                    </div>
                </div>
            )}
        </>
    );
};

export default EditMode;
