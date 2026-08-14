import { useScene } from '../../context/SceneContext';
import { useSiteContent } from '../../hooks/useSiteContent';
import '../../styles/ScreenReaderOverlay.scss';

/**
 * ScreenReaderOverlay — A7 Accessibility
 *
 * Invisible HTML layer providing screen reader access to 3D canvas content.
 * Contains buttons/links matching interactive 3D elements (doors, rooms).
 * Visually hidden via .sr-only but fully accessible to assistive tech.
 */
const ScreenReaderOverlay = () => {
    const { hasEntered, isInRoom, currentRoom, teleportTo, requestExit } = useScene();
    const { data } = useSiteContent();
    const meta = data.meta || {};
    const sections = data.sections || [];

    return (
        <div className="sr-overlay" role="complementary" aria-label="3D 个人简介站的无障碍导航">
            {/* Skip to content link */}
            <a href="#sr-main-nav" className="sr-only sr-focusable">
                跳转到无障碍导航
            </a>

            {/* Main accessible navigation */}
            <nav id="sr-main-nav" className="sr-only" aria-label="个人简介站板块">
                <h1>{meta.name || '我的名字'} — 个人简介站</h1>
                <h2>板块导航</h2>

                {!hasEntered && (
                    <p>欢迎来到{meta.name || '我的名字'}的交互式 3D 个人简介站。点击或按回车打开入口大门进入走廊。</p>
                )}

                {hasEntered && !isInRoom && (
                    <>
                        <p>你正在走廊中，共有 5 扇门，从左到右依次是：</p>
                        <ul>
                            {sections.map((section) => (
                                <li key={section.id}>
                                    <button onClick={() => teleportTo(section.id)} type="button">
                                        {section.title}（{section.items.length} 条信息）
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </>
                )}

                {hasEntered && isInRoom && (
                    <>
                        <p>
                            你正在「
                            {sections.find((s) => s.id === currentRoom)?.title || currentRoom}
                            」板块。
                        </p>
                        <button onClick={requestExit} type="button">
                            返回走廊
                        </button>

                        {(() => {
                            const section = sections.find((s) => s.id === currentRoom);
                            if (!section) return null;
                            return (
                                <div aria-label={`${section.title} 板块内容`}>
                                    <h3>{section.title}</h3>
                                    <ul>
                                        {section.items.map((item) => (
                                            <li key={item.id}>
                                                <h4>{item.title}</h4>
                                                {item.image && <span>（本条信息带照片）</span>}
                                                <p>{item.description}</p>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            );
                        })()}

                        {/* Quick navigation to other rooms */}
                        <h3>快速切换</h3>
                        <ul>
                            {sections
                                .filter((s) => s.id !== currentRoom)
                                .map((s) => (
                                    <li key={s.id}>
                                        <button onClick={() => teleportTo(s.id)} type="button">
                                            前往{s.title}
                                        </button>
                                    </li>
                                ))}
                        </ul>
                    </>
                )}
            </nav>

            {/* Live region for state changes */}
            <div aria-live="polite" aria-atomic="true" className="sr-only">
                {isInRoom && `已进入${sections.find((s) => s.id === currentRoom)?.title || currentRoom}板块`}
            </div>
        </div>
    );
};

export default ScreenReaderOverlay;
