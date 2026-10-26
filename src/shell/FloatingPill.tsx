import React, { useState, useEffect, useRef } from "react";

interface FloatingPillProps {
  onOpen: () => void;
  position?: "right" | "left";
}

export const FloatingPill: React.FC<FloatingPillProps> = ({ onOpen, position: propPosition }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Resolve side position (prop or saved preferences, default "right")
  const [position, setPosition] = useState<"right" | "left">(propPosition || "right");

  useEffect(() => {
    if (propPosition) {
      setPosition(propPosition);
      return;
    }
    try {
      const saved = localStorage.getItem("auzaar_preferences");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.sidebarPosition === "left" || parsed?.sidebarPosition === "right") {
          setPosition(parsed.sidebarPosition);
        }
      }
    } catch {
      // fallback to right
    }
  }, [propPosition]);

  // Persisted vertical position (default 42% or clamped pixel value)
  const [topPos, setTopPos] = useState<string>(() => {
    try {
      return localStorage.getItem("auzaar_pill_y") || "42%";
    } catch {
      return "42%";
    }
  });

  const isDraggingRef = useRef(false);
  const startYRef = useRef(0);
  const startTopPxRef = useRef(0);
  const hasMovedRef = useRef(false);
  const pillRef = useRef<HTMLDivElement | null>(null);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Left click only
    isDraggingRef.current = true;
    hasMovedRef.current = false;
    startYRef.current = e.clientY;

    if (pillRef.current) {
      const rect = pillRef.current.getBoundingClientRect();
      startTopPxRef.current = rect.top;
    }

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const deltaY = moveEvent.clientY - startYRef.current;
      if (Math.abs(deltaY) > 3) {
        hasMovedRef.current = true;
        setIsDragging(true);
      }
      if (hasMovedRef.current) {
        const clampedY = Math.max(16, Math.min(window.innerHeight - 44, startTopPxRef.current + deltaY));
        const newTopStr = `${Math.round(clampedY)}px`;
        setTopPos(newTopStr);
      }
    };

    const handleMouseUp = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        setIsDragging(false);
        if (hasMovedRef.current && pillRef.current) {
          try {
            const rect = pillRef.current.getBoundingClientRect();
            const finalTop = `${Math.round(rect.top)}px`;
            localStorage.setItem("auzaar_pill_y", finalTop);
          } catch {
            // ignore localStorage errors
          }
        }
      }
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("mouseup", handleMouseUp, { once: true });
  };

  const handleClick = (e: React.MouseEvent) => {
    if (hasMovedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    onOpen();
  };

  const isRight = position === "right";

  return (
    <div
      ref={pillRef}
      onClick={handleClick}
      onMouseDown={handleMouseDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      title="Open Auzaar Pro (⌘+Shift+A) • Drag to move"
      style={{
        position: "fixed",
        top: topPos,
        right: isRight ? 0 : "auto",
        left: isRight ? "auto" : 0,
        zIndex: 2147483640,
        cursor: isDragging ? "grabbing" : "pointer",
        transform: isHovered && !isDragging
          ? isRight ? "translateX(-2px)" : "translateX(2px)"
          : "translateX(0)",
        transition: isDragging ? "none" : "transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.18s ease, box-shadow 0.18s ease",
        display: "flex",
        alignItems: "center",
        padding: isRight ? "3px 3px 3px 5px" : "3px 5px 3px 3px",
        borderTopLeftRadius: isRight ? 7 : 0,
        borderBottomLeftRadius: isRight ? 7 : 0,
        borderTopRightRadius: isRight ? 0 : 7,
        borderBottomRightRadius: isRight ? 0 : 7,
        background: "linear-gradient(135deg, rgba(15, 17, 26, 0.92) 0%, rgba(30, 27, 75, 0.92) 100%)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        border: "1px solid rgba(99, 102, 241, 0.35)",
        borderRight: isRight ? "none" : "1px solid rgba(99, 102, 241, 0.35)",
        borderLeft: isRight ? "1px solid rgba(99, 102, 241, 0.35)" : "none",
        opacity: isHovered || isDragging ? 1 : 0.72,
        boxShadow: isHovered || isDragging
          ? "0 4px 16px rgba(99, 102, 241, 0.45), 0 0 8px rgba(99, 102, 241, 0.25)"
          : "0 2px 8px rgba(0, 0, 0, 0.35)",
        userSelect: "none",
        WebkitUserSelect: "none",
      }}
    >
      <div
        style={{
          width: 18,
          height: 18,
          borderRadius: 4,
          background: "rgba(99, 102, 241, 0.22)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          pointerEvents: "none",
        }}
      >
        <img
          src={chrome.runtime.getURL("icons/icon32.png")}
          alt="Auzaar Pro"
          style={{ width: 14, height: 14, borderRadius: 3, objectFit: "contain", pointerEvents: "none" }}
        />
      </div>
    </div>
  );
};
