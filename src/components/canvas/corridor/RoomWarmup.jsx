import { useRef, useState, useEffect, Suspense } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

// Eagerly import room component
import BulletinRoom from '../rooms/Bulletin/BulletinRoom';

/**
 * RoomWarmup Component
 * 
 * Mounts all 5 bulletin rooms off-screen during the preloader phase to force
 * shader compilation and texture upload to GPU. After a few frames,
 * it unmounts the rooms to free memory. This ensures the first room
 * entry has zero shader compilation stutter.
 * 
 * Positioned 500 units below the scene so nothing is visible.
 * Audio components won't be audible at this distance.
 */
const RoomWarmup = ({ onWarmupComplete, isLowTier }) => {
    const [isDone, setIsDone] = useState(false);
    const frameCount = useRef(0);
    const completeFired = useRef(false);
    const { gl, scene, camera } = useThree();

    // Wait for rooms to render a few frames, then compile and unmount
    const warmupStart = useRef(performance.now());

    // 安全兜底：若 compileAsync 长时间不返回（如软件渲染环境），
    // 强制完成预热，避免预加载界面永远卡住。
    useEffect(() => {
        const safety = setTimeout(() => {
            if (isDone) return;
            completeFired.current = true;
            requestAnimationFrame(() => {
                setIsDone(true);
                onWarmupComplete?.();
            });
        }, 12000);
        return () => clearTimeout(safety);
    }, [onWarmupComplete, isDone]);

    useFrame(() => {
        if (isDone || completeFired.current) return;

        frameCount.current++;

        // For low tier, we skip warmup, but still wait 1 frame for entrance to mount
        const targetFrames = isLowTier ? 1 : 3;

        if (frameCount.current >= targetFrames) {
            completeFired.current = true;

            const finishWarmup = () => {
                const warmupDuration = ((performance.now() - warmupStart.current) / 1000).toFixed(2);
                // console.info(`🔥 GPU/Shader Warmup Complete: ${warmupDuration}s ${isLowTier ? '(Bypassed for LOW tier)' : ''}`);
                
                requestAnimationFrame(() => {
                    setIsDone(true);
                    onWarmupComplete?.();
                });
            };

            // On low tier, bypass intense gl.compileAsync to save memory and avoid Context Lost
            if (isLowTier) {
                finishWarmup();
                return;
            }

            // Force compile all shaders in the scene (including warm-up rooms)
            // Use 2026 compileAsync to avoid blocking the main thread!
            if (gl.compileAsync) {
                gl.compileAsync(scene, camera, scene)
                    .then(finishWarmup)
                    .catch((err) => {
                        console.error('Async compilation failed, falling back to sync', err);
                        gl.compile(scene, camera);
                        finishWarmup();
                    });
            } else {
                gl.compile(scene, camera);
                finishWarmup();
            }
        }
    });

    if (isDone) return null;

    // Do not mount rooms at all on low end devices to prevent WebGL Context Lost
    if (isLowTier) return null;

    // Dummy handlers to prevent errors (rooms expect these props)
    const noop = () => {};

    // 五个板块的 roomId（与走廊门一致）
    const SECTION_IDS = ['profile', 'competition', 'skills', 'leadership', 'about'];

    return (
        <group position={[0, -500, 0]}>
            {/* Mount all bulletin rooms in Suspense - positioned far below camera */}
            {SECTION_IDS.map((sectionId, index) => (
                <Suspense fallback={null} key={sectionId}>
                    <group position={[(index % 2 === 0 ? -1 : 1) * 22, 0, -index * 60]}>
                        <BulletinRoom
                            sectionId={sectionId}
                            showRoom={true}
                            onReady={noop}
                            isExiting={false}
                            isWarmup={true}
                        />
                    </group>
                </Suspense>
            ))}
        </group>
    );
};

export default RoomWarmup;
