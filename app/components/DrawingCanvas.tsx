'use client';

import { useEffect, useRef, useState } from 'react';
import type { Canvas as FabricCanvas, PencilBrush, CircleBrush } from 'fabric';

type Tool = 'pen' | 'brush' | 'paint-bucket' | 'eyedropper' | 'eraser';

const NOUNS = [
  'apple', 'bird', 'castle', 'dragon', 'elephant', 'forest', 'galaxy', 'house',
  'island', 'jungle', 'knight', 'lighthouse', 'mountain', 'ocean', 'palace',
  'quill', 'river', 'sunset', 'tiger', 'universe', 'volcano', 'waterfall',
  'xylophone', 'yacht', 'zebra', 'cat', 'dog', 'tree', 'car', 'book',
  'star', 'moon', 'cloud', 'flower', 'robot', 'butterfly', 'rocket', 'crown'
];

// Helper function to convert hex to RGB
const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
};

export default function DrawingCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<FabricCanvas | null>(null);
  const fabricRef = useRef<typeof import('fabric') | null>(null);
  const [currentTool, setCurrentTool] = useState<Tool>('pen');
  const [color, setColor] = useState('#000000');
  const [brushSize, setBrushSize] = useState(5);
  const [prompt, setPrompt] = useState<string>('');

  // Generate random prompt on mount
  useEffect(() => {
    generatePrompt();
  }, []);

  // Initialize fabric canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    let mounted = true;

    // Dynamically import fabric.js to avoid SSR issues
    import('fabric').then((fabric) => {
      if (!mounted || !canvasRef.current) return;
      
      fabricRef.current = fabric;
      const { Canvas, PencilBrush } = fabric;

      const canvas = new Canvas(canvasRef.current, {
        width: 600,
        height: 600,
        backgroundColor: '#ffffff',
      });

      fabricCanvasRef.current = canvas;

      // Set up initial free drawing with pen tool
      canvas.isDrawingMode = true;
      canvas.freeDrawingBrush = new PencilBrush(canvas);
      canvas.freeDrawingBrush.width = brushSize;
      canvas.freeDrawingBrush.color = color;
    });

    return () => {
      mounted = false;
      if (fabricCanvasRef.current) {
        fabricCanvasRef.current.dispose();
      }
    };
  }, []);

  // Update brush settings when tool or settings change
  useEffect(() => {
    if (!fabricCanvasRef.current || !fabricRef.current) return;

    const canvas = fabricCanvasRef.current;
    const { PencilBrush, CircleBrush } = fabricRef.current;

    // Remove existing mouse event listeners
    canvas.off('mouse:down');

    switch (currentTool) {
      case 'pen':
        canvas.isDrawingMode = true;
        canvas.freeDrawingBrush = new PencilBrush(canvas);
        canvas.freeDrawingBrush.width = brushSize;
        canvas.freeDrawingBrush.color = color;
        break;
      case 'brush':
        canvas.isDrawingMode = true;
        const brush = new CircleBrush(canvas);
        brush.width = brushSize;
        // Use RGBA color with opacity for softer brush effect
        const rgb = hexToRgb(color);
        if (rgb) {
          brush.color = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.7)`;
        } else {
          brush.color = color;
        }
        canvas.freeDrawingBrush = brush;
        break;
      case 'eraser':
        canvas.isDrawingMode = true;
        canvas.freeDrawingBrush = new CircleBrush(canvas);
        canvas.freeDrawingBrush.width = brushSize;
        canvas.freeDrawingBrush.color = '#ffffff';
        break;
      case 'paint-bucket':
        canvas.isDrawingMode = false;
        canvas.defaultCursor = 'default';
        canvas.on('mouse:down', (opt) => {
          canvas.backgroundColor = color;
          canvas.renderAll();
        });
        break;
      case 'eyedropper':
        canvas.isDrawingMode = false;
        canvas.defaultCursor = 'crosshair';
        canvas.on('mouse:down', (opt) => {
          // Use opt.pointer instead of deprecated getPointer
          const pointer = opt.pointer;
          
          // Get the lower canvas element for pixel data
          const lowerCanvas = canvas.getElement();
          const ctx = lowerCanvas.getContext('2d');
          
          if (ctx && pointer) {
            const imageData = ctx.getImageData(Math.round(pointer.x), Math.round(pointer.y), 1, 1);
            const [r, g, b, a] = imageData.data;
            
            // Check if the pixel is transparent or matches background
            if (a < 128) {
              const bgColor = canvas.backgroundColor;
              // Handle background color - in fabric v6, backgroundColor is typically a string
              if (typeof bgColor === 'string') {
                setColor(bgColor);
              } else {
                // Fallback to white if background color is not a string
                setColor('#ffffff');
              }
            } else {
              const hex = `#${[r, g, b].map(x => x.toString(16).padStart(2, '0')).join('')}`;
              setColor(hex);
            }
          }
          
          setCurrentTool('pen');
        });
        break;
    }
  }, [currentTool, color, brushSize]);

  const generatePrompt = () => {
    const randomNoun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    setPrompt(randomNoun);
  };

  const handleToolSelect = (tool: Tool) => {
    setCurrentTool(tool);
  };

  const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setColor(e.target.value);
  };

  const handleBrushSizeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBrushSize(parseInt(e.target.value));
  };


  const handlePost = () => {
    // TODO: Implement post functionality
    console.log('Post clicked');
  };

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Left Toolbar */}
      <div className="w-20 bg-white border-r border-gray-300 flex flex-col items-center py-4 gap-4">
        <button
          onClick={() => handleToolSelect('pen')}
          className={`w-12 h-12 rounded-lg border-2 flex items-center justify-center transition-colors ${
            currentTool === 'pen'
              ? 'bg-blue-500 border-blue-600 text-white'
              : 'bg-gray-50 border-gray-300 hover:bg-gray-100'
          }`}
          title="Pen"
        >
          ✏️
        </button>
        <button
          onClick={() => handleToolSelect('brush')}
          className={`w-12 h-12 rounded-lg border-2 flex items-center justify-center transition-colors ${
            currentTool === 'brush'
              ? 'bg-blue-500 border-blue-600 text-white'
              : 'bg-gray-50 border-gray-300 hover:bg-gray-100'
          }`}
          title="Brush"
        >
          🖌️
        </button>
        <button
          onClick={() => handleToolSelect('paint-bucket')}
          className={`w-12 h-12 rounded-lg border-2 flex items-center justify-center transition-colors ${
            currentTool === 'paint-bucket'
              ? 'bg-blue-500 border-blue-600 text-white'
              : 'bg-gray-50 border-gray-300 hover:bg-gray-100'
          }`}
          title="Paint Bucket"
        >
          🪣
        </button>
        <button
          onClick={() => handleToolSelect('eyedropper')}
          className={`w-12 h-12 rounded-lg border-2 flex items-center justify-center transition-colors ${
            currentTool === 'eyedropper'
              ? 'bg-blue-500 border-blue-600 text-white'
              : 'bg-gray-50 border-gray-300 hover:bg-gray-100'
          }`}
          title="Eyedropper"
        >
          👁️
        </button>
        <button
          onClick={() => handleToolSelect('eraser')}
          className={`w-12 h-12 rounded-lg border-2 flex items-center justify-center transition-colors ${
            currentTool === 'eraser'
              ? 'bg-blue-500 border-blue-600 text-white'
              : 'bg-gray-50 border-gray-300 hover:bg-gray-100'
          }`}
          title="Eraser"
        >
          🧹
        </button>
        
        <div className="w-full h-px bg-gray-300 my-2" />
        
        <div className="flex flex-col items-center gap-2">
          <input
            type="color"
            value={color}
            onChange={handleColorChange}
            className="w-12 h-12 rounded-lg border-2 border-gray-300 cursor-pointer"
            title="Color Picker"
          />
          <input
            type="range"
            min="1"
            max="50"
            value={brushSize}
            onChange={handleBrushSizeChange}
            className="w-12"
            title="Brush Size"
          />
          <span className="text-xs text-gray-600">{brushSize}</span>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col items-center justify-center p-8">
        {/* Prompt Box */}
        <div className="mb-6">
          <div className="bg-white rounded-lg shadow-md p-4 border-2 border-gray-300 w-[628px]">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">
                  Prompt:
                </label>
                <p className="text-2xl font-bold text-gray-900">{prompt}</p>
              </div>
              <button
                onClick={generatePrompt}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                New Prompt
              </button>
            </div>
          </div>
        </div>

        {/* Canvas Container - Maintains 1:1 aspect ratio */}
        <div className="bg-white rounded-lg shadow-lg p-4 border-2 border-gray-300 inline-block">
          <canvas ref={canvasRef} />
        </div>

        {/* Post Button */}
        <button
          onClick={handlePost}
          className="fixed bottom-8 right-8 px-6 py-3 bg-green-500 text-white rounded-lg shadow-lg hover:bg-green-600 transition-colors font-medium"
        >
          Post
        </button>
      </div>
    </div>
  );
}

