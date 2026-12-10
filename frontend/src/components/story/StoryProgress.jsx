import React, {
    forwardRef,
    useImperativeHandle,
    useLayoutEffect,
    useRef
} from "react";

// Progress bar at the top of a story.
// Updates scaleX directly on the DOM instead of re-rendering React every frame → smooth 60fps.
const StoryProgress = forwardRef(function StoryProgress(
    { count, index },
    ref
) {
    const fills = useRef([]);

    // Clear all previous inline progress when switching stories (done/active classes handle the rest)
    useLayoutEffect(() => {
        fills.current.forEach(el => {
            if (el) el.style.transform = "";
        });
    }, [index, count]);

    useImperativeHandle(
        ref,
        () => ({
            set(p) {
                const el = fills.current[index];
                if (el) {
                    const v = Math.max(0, Math.min(1, Number(p) || 0));
                    el.style.transform = `scaleX(${v})`;
                }
            }
        }),
        [index]
    );

    return (
        <div className="sync-story-progress-row" aria-hidden="true">
            {Array.from({ length: count }, (_, i) => (
                <div
                    key={i}
                    className={`sync-sv-seg ${
                        i < index ? "done" : i === index ? "active" : ""
                    }`}
                >
                    <i
                        ref={el => {
                            fills.current[i] = el;
                        }}
                    />
                </div>
            ))}
        </div>
    );
});

export default StoryProgress;
