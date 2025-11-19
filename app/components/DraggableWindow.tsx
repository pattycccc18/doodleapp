'use client';

import { useState, useRef, useEffect, ReactNode } from 'react';

interface DraggableWindowProps {
  title: string;
  children: ReactNode;
  defaultPosition?: { x: number; y: number };
  defaultSide?: 'left' | 'right' | 'top' | 'bottom';
  width?: number;
  height?: number;
}

export default function DraggableWindow({
  title,
  children,
  defaultPosition,
  defaultSide = 'left',
  width = 250,
  height = 400,
}: DraggableWindowProps) {
  const [position, setPosition] = useState(
    defaultPosition || { x: 100, y: 100 }
  );
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const windowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Set initial position based on side
    if (!defaultPosition && typeof window !== 'undefined') {
      const sidePositions = {
        left: { x: 20, y: 100 },
        right: { x: window.innerWidth - width - 20, y: 100 },
        top: { x: window.innerWidth / 2 - width / 2, y: 20 },
        bottom: { x: window.innerWidth / 2 - width / 2, y: window.innerHeight - height - 20 },
      };
      setPosition(sidePositions[defaultSide]);
    }
  }, [defaultSide, defaultPosition, width, height]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (windowRef.current) {
      const rect = windowRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
      setIsDragging(true);
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setPosition({
          x: e.clientX - dragOffset.x,
          y: e.clientY - dragOffset.y,
        });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);

  return (
    <div
      ref={windowRef}
      className="fixed bg-gray-900 border border-gray-700 rounded-lg shadow-2xl z-50 flex flex-col"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        width: `${width}px`,
        height: `${height}px`,
        cursor: isDragging ? 'grabbing' : 'default',
      }}
    >
      {/* Title Bar - Draggable */}
      <div
        onMouseDown={handleMouseDown}
        className="bg-gray-800 border-b border-gray-700 px-3 py-2 rounded-t-lg cursor-grab active:cursor-grabbing flex items-center justify-between select-none"
      >
        <h3 className="text-sm font-semibold text-gray-300">{title}</h3>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-gray-600"></div>
          <div className="w-2 h-2 rounded-full bg-gray-600"></div>
          <div className="w-2 h-2 rounded-full bg-gray-600"></div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">{children}</div>
    </div>
  );
}

