import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Text, useTexture } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useScene } from '../../../../context/SceneContext';
import { useAchievements } from '../../../../context/AchievementsContext';
import { useSiteContent } from '../../../../hooks/useSiteContent';

// 中文 3D 文字字体（本地文件，SimHei 黑体）
const CHINESE_FONT = '/fonts/SimHei.ttf';

const BOARD_WIDTH = 16;
const MIN_BOARD_HEIGHT = 8.4;
const BOARD_Z = -7;
const CARD_HEIGHT = 1.5;
const ROW_GAP = 1;
const BOARD_TOP_MARGIN = 1.55;
const BOARD_BOTTOM_MARGIN = 0.9;
const VIEW_HEIGHT = 8.4;

// 卡片纸面配色（按 id 哈希稳定选色，让公告栏更丰富）
const PAPER_COLORS = ['#fbf6e8', '#f6efdc', '#f3e8d6', '#fdf3df', '#efe7d2'];

// 根据 id 生成稳定的伪随机数
function hashOf(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
        h = (h * 31 + str.charCodeAt(i)) >>> 0;
    }
    return h;
}

/**
 * BulletinRoom — 公告栏房间
 *
 * 板块内所有条目以公告栏卡片形式展示，点击卡片通过 GlobalOverlay 放大查看详情
 * （上方主图 + 下方介绍文字）。支持任意条数：自动铺满可滚动网格。
 */
const BulletinRoom = ({ sectionId, showRoom, onReady, isExiting }) => {
    const { openOverlay, isTeleporting, overlayContent } = useScene();
    const { unlockAchievement, hidePopup } = useAchievements();
    const { data, isEditMode } = useSiteContent();
    const { camera } = useThree();
    const cameraRef = useRef(camera);

    const section = useMemo(
        () => data.sections.find((s) => s.id === sectionId),
        [data.sections, sectionId]
    );
    const items = useMemo(() => section?.items || [], [section?.items]);

    const [hoveredIndex, setHoveredIndex] = useState(null);
    const targetScroll = useRef(0);
    const currentScroll = useRef(0);
    const touchStartY = useRef(null);
    const [textures, setTextures] = useState({});
    const texturesRef = useRef({});

    // 公告栏与装饰贴图
    const boardTexture = useTexture('/textures/paper-texture.webp');
    const pencilTexture = useTexture('/textures/corridor/decorations/pencil.webp');
    const coffeeTexture = useTexture('/textures/corridor/decorations/coffee_cup.webp');
    const paperBallTexture = useTexture('/textures/corridor/decorations/paper_ball.webp');

    // 异步加载条目照片（dataURL），空图片不加载，显示纸面
    useEffect(() => {
        const loader = new THREE.TextureLoader();
        let disposed = false;
        const loaded = {};

        Object.values(texturesRef.current).forEach((tex) => tex.dispose());
        texturesRef.current = loaded;
        // Reset stale image textures before loading the current section.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setTextures({});

        items.forEach((item) => {
            if (!item.image) return;
            loader.load(
                item.image,
                (tex) => {
                    if (disposed) {
                        tex.dispose();
                        return;
                    }
                    tex.colorSpace = THREE.SRGBColorSpace;
                    loaded[item.id] = tex;
                    setTextures((prev) => ({ ...prev, [item.id]: tex }));
                },
                undefined,
                () => {}
            );
        });

        return () => {
            disposed = true;
        };
    }, [items]);

    // 房间内容就绪信号（通知 DoorSection 完成入场）
    useEffect(() => {
        if (!showRoom) return;
        const timer = setTimeout(() => onReady?.(), 300);
        return () => clearTimeout(timer);
    }, [showRoom, onReady]);

    // 退房/传送时关闭成就提示
    useEffect(() => {
        if (isExiting || isTeleporting) hidePopup();
    }, [isExiting, isTeleporting, hidePopup]);

    // 切换板块或条目数量变化时回到顶部
    useEffect(() => {
        targetScroll.current = 0;
        currentScroll.current = 0;
    }, [sectionId, items.length]);

    // 所有卡片使用同一块可延展的公告栏，数量越多公告栏越长。
    const grid = useMemo(() => {
        const n = items.length;
        if (n === 0) {
            return {
                cols: 1,
                rows: 1,
                cardW: 2.6,
                cardH: CARD_HEIGHT,
                boardHeight: MIN_BOARD_HEIGHT,
                positions: [],
            };
        }
        const cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4;
        const rows = Math.ceil(n / cols);
        const marginX = 1.4;
        const gapX = 0.8;
        const usableW = BOARD_WIDTH - marginX * 2;
        const cardW = Math.min((usableW - gapX * (cols - 1)) / cols, 3.4);
        const boardHeight = Math.max(
            MIN_BOARD_HEIGHT,
            BOARD_TOP_MARGIN + BOARD_BOTTOM_MARGIN + rows * CARD_HEIGHT + (rows - 1) * ROW_GAP
        );
        const totalW = cardW * cols + gapX * (cols - 1);
        const startX = -totalW / 2 + cardW / 2;
        const startY = boardHeight / 2 - BOARD_TOP_MARGIN - CARD_HEIGHT / 2;
        const positions = items.map((item, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);
            return {
                x: startX + col * (cardW + gapX),
                y: startY - row * (CARD_HEIGHT + ROW_GAP),
                tilt: ((hashOf(item.id) % 7) - 3) * 0.025,
            };
        });
        return { cols, rows, cardW, cardH: CARD_HEIGHT, boardHeight, positions };
    }, [items]);

    const maxScroll = Math.max(0, grid.boardHeight - VIEW_HEIGHT);
    const applyScrollDelta = useCallback((delta) => {
        targetScroll.current = THREE.MathUtils.clamp(
            targetScroll.current + delta,
            0,
            maxScroll
        );
    }, [maxScroll]);

    useEffect(() => {
        if (!showRoom) return undefined;

        const isUiTarget = (target) =>
            target instanceof Element &&
            Boolean(target.closest('.edit-mode-panel, .global-overlay-wrapper'));

        const handleWheel = (event) => {
            if (isEditMode || overlayContent || isExiting || isTeleporting || isUiTarget(event.target) || maxScroll <= 0) {
                return;
            }
            event.preventDefault();
            event.stopPropagation();
            applyScrollDelta(event.deltaY * 0.012);
        };

        const handleTouchStart = (event) => {
            if (isEditMode || overlayContent || isExiting || isTeleporting || isUiTarget(event.target)) return;
            touchStartY.current = event.touches[0]?.clientY ?? null;
        };

        const handleTouchMove = (event) => {
            if (touchStartY.current === null || isEditMode || overlayContent || isExiting || isTeleporting) return;
            const currentY = event.touches[0]?.clientY;
            if (typeof currentY !== 'number') return;
            event.preventDefault();
            event.stopPropagation();
            applyScrollDelta((touchStartY.current - currentY) * 0.018);
            touchStartY.current = currentY;
        };

        const clearTouch = () => {
            touchStartY.current = null;
        };

        window.addEventListener('wheel', handleWheel, { passive: false, capture: true });
        window.addEventListener('touchstart', handleTouchStart, { passive: true, capture: true });
        window.addEventListener('touchmove', handleTouchMove, { passive: false, capture: true });
        window.addEventListener('touchend', clearTouch, { passive: true, capture: true });

        return () => {
            window.removeEventListener('wheel', handleWheel, { capture: true });
            window.removeEventListener('touchstart', handleTouchStart, { capture: true });
            window.removeEventListener('touchmove', handleTouchMove, { capture: true });
            window.removeEventListener('touchend', clearTouch, { capture: true });
            touchStartY.current = null;
        };
    }, [applyScrollDelta, isEditMode, isExiting, isTeleporting, maxScroll, overlayContent, showRoom]);

    useFrame(() => {
        if (!showRoom || overlayContent || isExiting || isTeleporting) return;
        currentScroll.current = THREE.MathUtils.lerp(
            currentScroll.current,
            targetScroll.current,
            0.12
        );
        cameraRef.current.position.y = 0.2 - currentScroll.current;
    });

    useEffect(() => () => {
        cameraRef.current.position.y = 0.2;
    }, []);

    const handleCardClick = (item) => {
        if (!item) return;
        unlockAchievement('gallery_inspect');
        openOverlay({
            layout: 'bulletin',
            title: item.title,
            image: item.image,
            description: item.description,
            sectionTitle: section?.title || '',
        });
    };

    return (
        <group position={[0, 0, 0]}>
            {/* 公告栏墙板 */}
            <group position={[0, 0.4, BOARD_Z]}>
                {/* 外框 */}
                <mesh position={[0, 0, -0.05]}>
                    <planeGeometry args={[BOARD_WIDTH + 0.4, grid.boardHeight + 0.4]} />
                    <meshBasicMaterial color="#3a2c1c" />
                </mesh>

                {/* 板面（软木质感） */}
                <mesh>
                    <planeGeometry args={[BOARD_WIDTH, grid.boardHeight]} />
                    <meshBasicMaterial color="#c9a06c" map={boardTexture} toneMapped={false} />
                </mesh>

                {/* 板块标题 */}
                <Text
                    position={[0, grid.boardHeight / 2 - 0.75, 0.06]}
                    fontSize={0.55}
                    font={CHINESE_FONT}
                    color="#1a1a1a"
                    anchorX="center"
                    anchorY="middle"
                    maxWidth={BOARD_WIDTH - 2}
                >
                    {section?.title || ''}
                </Text>

                {/* 分隔线装饰 */}
                <mesh position={[0, grid.boardHeight / 2 - 1.25, 0.05]}>
                    <planeGeometry args={[BOARD_WIDTH - 2, 0.04]} />
                    <meshBasicMaterial color="#8a6b45" />
                </mesh>

                {/* 绳线装饰 */}
                <mesh position={[0, grid.boardHeight / 2 - 1.62, 0.05]} rotation={[0, 0, 0.012]}>
                    <planeGeometry args={[BOARD_WIDTH - 1.5, 0.06]} />
                    <meshBasicMaterial color="#6b5b3e" />
                </mesh>

                {/* 信息卡片 */}
                {items.map((item, index) => {
                    const pos = grid.positions[index];
                    const isHovered = hoveredIndex === index;
                    const tex = textures[item.id];
                    const paperColor = PAPER_COLORS[hashOf(item.id) % PAPER_COLORS.length];
                    const titleSize = Math.max(0.14, Math.min(0.24, grid.cardW * 0.09));
                    const stripH = 0.46;
                    const stripY = -grid.cardH / 2 + stripH / 2;

                    return (
                        <group
                            key={item.id}
                            position={[pos.x, pos.y, 0.1]}
                            rotation={[0, 0, pos.tilt]}
                            scale={isHovered ? 1.06 : 1}
                            onPointerOver={(e) => {
                                e.stopPropagation();
                                setHoveredIndex(index);
                                document.body.style.cursor = 'pointer';
                            }}
                            onPointerOut={() => {
                                setHoveredIndex(null);
                                document.body.style.cursor = 'auto';
                            }}
                            onClick={(e) => {
                                e.stopPropagation();
                                handleCardClick(item);
                            }}
                        >
                            {/* 卡片描边 */}
                            <mesh position={[0, 0, -0.02]}>
                                <planeGeometry args={[grid.cardW + 0.12, grid.cardH + 0.12]} />
                                <meshBasicMaterial color="#1a1a1a" />
                            </mesh>

                            {/* 照片或纸面 */}
                            <mesh>
                                <planeGeometry args={[grid.cardW, grid.cardH]} />
                                {tex ? (
                                    <meshBasicMaterial map={tex} toneMapped={false} />
                                ) : (
                                    <meshBasicMaterial color={paperColor} />
                                )}
                            </mesh>

                            {/* 底部半透明标题色带 */}
                            <mesh position={[0, stripY, 0.04]}>
                                <planeGeometry args={[grid.cardW, stripH]} />
                                <meshBasicMaterial color="#1a1a1a" transparent opacity={0.72} />
                            </mesh>
                            <Text
                                position={[0, stripY, 0.05]}
                                fontSize={titleSize}
                                font={CHINESE_FONT}
                                color="#ffffff"
                                anchorX="center"
                                anchorY="middle"
                                maxWidth={grid.cardW - 0.24}
                                textAlign="center"
                            >
                                {item.title || '未命名'}
                            </Text>

                            {/* 图钉 */}
                            <mesh position={[0, grid.cardH / 2 - 0.12, 0.05]}>
                                <sphereGeometry args={[0.07, 12, 12]} />
                                <meshBasicMaterial color="#b03a2e" />
                            </mesh>

                            {/* 两角胶带 */}
                            <mesh
                                position={[-grid.cardW / 2 + 0.2, grid.cardH / 2 - 0.2, 0.04]}
                                rotation={[0, 0, 0.8]}
                            >
                                <planeGeometry args={[0.34, 0.15]} />
                                <meshBasicMaterial color="#e8d9a8" transparent opacity={0.85} />
                            </mesh>
                            <mesh
                                position={[grid.cardW / 2 - 0.2, grid.cardH / 2 - 0.2, 0.04]}
                                rotation={[0, 0, -0.8]}
                            >
                                <planeGeometry args={[0.34, 0.15]} />
                                <meshBasicMaterial color="#e8d9a8" transparent opacity={0.85} />
                            </mesh>
                        </group>
                    );
                })}

                {/* 空状态提示 */}
                {items.length === 0 && (
                    <Text
                        position={[0, -1, 0.1]}
                        fontSize={0.4}
                        font={CHINESE_FONT}
                        color="#6b4f2f"
                        anchorX="center"
                        anchorY="middle"
                        maxWidth={BOARD_WIDTH - 2}
                        textAlign="center"
                    >
                        暂无内容，点击右下角“编辑”按钮添加
                    </Text>
                )}

                {/* 木质台沿 */}
                <mesh position={[0, -grid.boardHeight / 2 - 0.22, 0.15]}>
                    <boxGeometry args={[BOARD_WIDTH + 1.2, 0.34, 0.5]} />
                    <meshBasicMaterial color="#8a6b45" />
                </mesh>

                {/* 台沿装饰 */}
                <mesh position={[-4.6, -grid.boardHeight / 2 - 0.06, 0.35]} rotation={[0, 0, -0.12]}>
                    <planeGeometry args={[1.15, 0.28]} />
                    <meshBasicMaterial color="#e0e0e0" map={pencilTexture} transparent alphaTest={0.05} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0.4, -grid.boardHeight / 2 - 0.04, 0.35]}>
                    <planeGeometry args={[0.42, 0.42]} />
                    <meshBasicMaterial color="#e0e0e0" map={coffeeTexture} transparent alphaTest={0.05} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[4.8, -grid.boardHeight / 2 - 0.05, 0.35]}>
                    <planeGeometry args={[0.34, 0.34]} />
                    <meshBasicMaterial color="#e0e0e0" map={paperBallTexture} transparent alphaTest={0.05} side={THREE.DoubleSide} />
                </mesh>

                {maxScroll > 0 && (
                    <Text
                        position={[0, -grid.boardHeight / 2 + 0.8, 0.1]}
                        fontSize={0.26}
                        font={CHINESE_FONT}
                        color="#4a3826"
                        anchorX="center"
                        anchorY="middle"
                    >
                        滚轮浏览更多内容
                    </Text>
                )}
            </group>

            {/* 让走廊出口方向有一点进深感：板后浅色墙面 */}
            <mesh position={[0, 0.4, BOARD_Z - 2]}>
                <planeGeometry args={[24, 14]} />
                <meshBasicMaterial color="#efe6d8" />
            </mesh>
        </group>
    );
};

export default BulletinRoom;
