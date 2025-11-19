'use client';

import { useEffect, useRef, useState, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import type {
  Canvas as FabricCanvas,
  PencilBrush,
  CircleBrush,
  Path as FabricPath,
} from 'fabric';

type Tool = 'pen' | 'brush' | 'paint-bucket' | 'eyedropper' | 'eraser';

interface Layer {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
}

export default function DrawPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<FabricCanvas | null>(null);
  const fabricRef = useRef<typeof import('fabric') | null>(null);
  const brushRef = useRef<PencilBrush | CircleBrush | null>(null);
  const toolMouseDownHandlerRef = useRef<((opt: any) => void) | null>(null);
  const [currentTool, setCurrentTool] = useState<Tool>('pen');
  const [color, setColor] = useState('#000000');
  const [brushSize, setBrushSize] = useState(5);
  const [prompt, setPrompt] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [hasDrawing, setHasDrawing] = useState(false);
  const strokeCountRef = useRef(0);
  const [layers, setLayers] = useState<Layer[]>([
    { id: '1', name: 'Layer 1', visible: true, opacity: 100 }
  ]);
  const [activeLayerId, setActiveLayerId] = useState('1');
  const canvasSize = 525; // Fixed 525x525 pixels (3/4 of previous size)

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/');
    }
  }, [user, authLoading, router]);

  // Fetch daily prompt
  useEffect(() => {
    if (user) {
      fetchPrompt();
    }
  }, [user]);

  const fetchPrompt = async () => {
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const res = await fetch('/api/prompt', {
        headers: { timezone },
      });
      if (res.ok) {
        const data = await res.json();
        setPrompt(data.prompt);
      }
    } catch (error) {
      console.error('Failed to fetch prompt:', error);
    } finally {
      setLoading(false);
    }
  };

  // Initialize fabric canvas (only once) - don't wait for auth
  useEffect(() => {
    if (!canvasRef.current) {
      return;
    }
    
    if (fabricCanvasRef.current) {
      return;
    }

    let mounted = true;

    import('fabric').then((fabric) => {
      if (!mounted || !canvasRef.current) {
        return;
      }
      
      fabricRef.current = fabric;
      const { Canvas, PencilBrush } = fabric;

      const canvas = new Canvas(canvasRef.current, {
        width: canvasSize,
        height: canvasSize,
        backgroundColor: '#ffffff',
      });

      fabricCanvasRef.current = canvas;
      // Basic drawing setup: disable selection while drawing and set a default pen
      canvas.selection = false;
      const brush = new PencilBrush(canvas);
      brush.width = brushSize;
      brush.color = color;
      brushRef.current = brush;
      canvas.freeDrawingBrush = brush;
      canvas.isDrawingMode = true;

      // Minimal path handler: mark paths non-selectable and track drawing state
      canvas.on('path:created', (e) => {
        if (e && e.path) {
          const path = e.path;
          path.selectable = false;
          path.evented = false;

          strokeCountRef.current++;
          const newHasDrawing = strokeCountRef.current > 0;
          setHasDrawing(newHasDrawing);
        }
      });
    });

    return () => {
      mounted = false;
      if (fabricCanvasRef.current) {
        fabricCanvasRef.current.dispose();
        fabricCanvasRef.current = null;
      }
    };
  }, []); // Initialize once when component mounts, don't wait for auth

  // Update brush settings and tool behavior when tool or settings change
  useEffect(() => {
    if (!fabricCanvasRef.current || !fabricRef.current) return;

    const canvas = fabricCanvasRef.current;
    const { PencilBrush, CircleBrush } = fabricRef.current;

    // Clean up any previous tool-specific mouse:down handler
    if (toolMouseDownHandlerRef.current) {
      canvas.off('mouse:down', toolMouseDownHandlerRef.current);
      toolMouseDownHandlerRef.current = null;
    }

    switch (currentTool) {
      case 'pen':
        canvas.selection = false;
        canvas.isDrawingMode = true;
        // Reuse brush if it exists and is a PencilBrush, otherwise create new
        let penBrush: PencilBrush;
        if (canvas.freeDrawingBrush && canvas.freeDrawingBrush instanceof PencilBrush) {
          penBrush = canvas.freeDrawingBrush as PencilBrush;
        } else if (brushRef.current && brushRef.current instanceof PencilBrush) {
          penBrush = brushRef.current as PencilBrush;
        } else {
          penBrush = new PencilBrush(canvas);
        }
        penBrush.width = brushSize;
        penBrush.color = color;
        brushRef.current = penBrush;
        canvas.freeDrawingBrush = penBrush;
        canvas.defaultCursor = 'crosshair';
        canvas.renderAll();
        break;
      case 'brush':
        canvas.selection = false;
        canvas.isDrawingMode = true;
        let brush: CircleBrush;
        if (canvas.freeDrawingBrush && canvas.freeDrawingBrush instanceof CircleBrush) {
          brush = canvas.freeDrawingBrush as CircleBrush;
        } else if (brushRef.current && brushRef.current instanceof CircleBrush) {
          brush = brushRef.current as CircleBrush;
        } else {
          brush = new CircleBrush(canvas);
        }
        brush.width = brushSize;
        brush.color = color;
        brushRef.current = brush;
        canvas.freeDrawingBrush = brush;
        canvas.defaultCursor = 'crosshair';
        canvas.renderAll();
        break;
      case 'eraser':
        canvas.selection = false;
        canvas.isDrawingMode = true;
        let eraserBrush: CircleBrush;
        if (canvas.freeDrawingBrush && canvas.freeDrawingBrush instanceof CircleBrush) {
          eraserBrush = canvas.freeDrawingBrush as CircleBrush;
        } else if (brushRef.current && brushRef.current instanceof CircleBrush) {
          eraserBrush = brushRef.current as CircleBrush;
        } else {
          eraserBrush = new CircleBrush(canvas);
        }
        eraserBrush.width = brushSize;
        eraserBrush.color = '#ffffff';
        brushRef.current = eraserBrush;
        canvas.freeDrawingBrush = eraserBrush;
        canvas.defaultCursor = 'crosshair';
        canvas.renderAll();
        break;
      case 'paint-bucket':
        canvas.isDrawingMode = false;
        canvas.selection = false;
        canvas.defaultCursor = 'pointer';
        toolMouseDownHandlerRef.current = (opt: any) => {
          canvas.backgroundColor = color;
          canvas.renderAll();
        };
        canvas.on('mouse:down', toolMouseDownHandlerRef.current);
        break;
      case 'eyedropper':
        canvas.isDrawingMode = false;
        canvas.selection = false;
        canvas.defaultCursor = 'crosshair';
        toolMouseDownHandlerRef.current = (opt: any) => {
          const lowerCanvas = canvas.getElement() as HTMLCanvasElement;
          const ctx = lowerCanvas.getContext('2d');
          const pointer = opt.pointer || canvas.getPointer(opt.e);

          if (ctx && pointer) {
            const imageData = ctx.getImageData(
              Math.round(pointer.x),
              Math.round(pointer.y),
              1,
              1
            );
            const [r, g, b, a] = imageData.data;

            if (a < 128) {
              const bgColor = canvas.backgroundColor;
              if (typeof bgColor === 'string') {
                setColor(bgColor);
              } else {
                setColor('#ffffff');
              }
            } else {
              const hex = `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
              setColor(hex);
            }
          }

          setCurrentTool('pen');
        };
        canvas.on('mouse:down', toolMouseDownHandlerRef.current);
        break;
    }
  }, [currentTool, color, brushSize]);

  const handleToolSelect = (tool: Tool) => {
    setCurrentTool(tool);
  };

  const handleColorChange = (e: ChangeEvent<HTMLInputElement>) => {
    setColor(e.target.value);
  };

  const handleBrushSizeChange = (e: ChangeEvent<HTMLInputElement>) => {
    setBrushSize(parseInt(e.target.value));
  };


  const addLayer = () => {
    const newLayer: Layer = {
      id: Date.now().toString(),
      name: `Layer ${layers.length + 1}`,
      visible: true,
      opacity: 100,
    };
    setLayers([...layers, newLayer]);
    setActiveLayerId(newLayer.id);
  };

  const deleteLayer = (layerId: string) => {
    if (layers.length <= 1) return; // Keep at least one layer
    const newLayers = layers.filter(l => l.id !== layerId);
    setLayers(newLayers);
    if (activeLayerId === layerId) {
      setActiveLayerId(newLayers[0].id);
    }
  };

  const toggleLayerVisibility = (layerId: string) => {
    setLayers(layers.map(l => 
      l.id === layerId ? { ...l, visible: !l.visible } : l
    ));
  };

  const handlePost = async () => {
    if (!hasDrawing) {
      alert('Please draw something before posting!');
      return;
    }

    if (!fabricCanvasRef.current) return;

    setSubmitting(true);
    try {
      const imageData = fabricCanvasRef.current.toDataURL();
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

      const res = await fetch('/api/drawings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          timezone,
        },
        body: JSON.stringify({ imageData, prompt }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to submit drawing');
      }

      const data = await res.json();
      router.push('/gallery');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to submit drawing');
    } finally {
      setSubmitting(false);
    }
  };

  // Redirect if not authenticated (use effect for navigation)
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/');
    }
  }, [authLoading, user, router]);

  // Show loading only if auth is still loading
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }
  
  // Show redirect message if not authenticated
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-xl">Redirecting to login...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-800">
      {/* Left Side - Toolbar and Layers Panel */}
      <div className="flex">
        {/* Left Toolbar - Clip Studio Paint Style */}
        <div className="w-16 bg-gray-900 border-r border-gray-700 flex flex-col items-center py-2 gap-1">
        <button
          onClick={() => handleToolSelect('pen')}
          className={`w-12 h-12 flex items-center justify-center transition-all ${
            currentTool === 'pen'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          } rounded`}
          title="Pen"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </button>
        <button
          onClick={() => handleToolSelect('brush')}
          className={`w-12 h-12 flex items-center justify-center transition-all ${
            currentTool === 'brush'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          } rounded`}
          title="Brush"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
          </svg>
        </button>
        <button
          onClick={() => handleToolSelect('eraser')}
          className={`w-12 h-12 flex items-center justify-center transition-all ${
            currentTool === 'eraser'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          } rounded`}
          title="Eraser"
        >
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            {/* Eraser - simple rectangular block with rounded bottom-left corner, tilted diagonally upward to the right */}
            <path d="M7 15 L15 7 L19 11 L11 19 Q10 20 9 20 L7 18 Q6 17 7 15 Z" fill="currentColor" />
            {/* Faint shadow line extending from bottom edge */}
            <path d="M9 20 L11 19" stroke="currentColor" strokeWidth="1.5" opacity="0.3" />
          </svg>
        </button>
        <button
          onClick={() => handleToolSelect('paint-bucket')}
          className={`w-12 h-12 flex items-center justify-center transition-all ${
            currentTool === 'paint-bucket'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          } rounded`}
          title="Paint Bucket"
        >
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            {/* Paint bucket - trapezoidal shape tilted diagonally, wider at top */}
            <path d="M7 15 L11 11 L19 11 L23 15 L23 19 L7 19 Z" fill="currentColor" />
            {/* Bucket handle/spout extending from left side, pointing down-left */}
            <path d="M7 15 Q5 13 5 11 Q5 9 7 9" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
            {/* Top rim/liquid fill - darker shade in upper portion */}
            <path d="M11 11 L19 11" stroke="currentColor" strokeWidth="2" opacity="0.4" />
            <rect x="11" y="11" width="8" height="2" fill="currentColor" opacity="0.3" />
          </svg>
        </button>
        <button
          onClick={() => handleToolSelect('eyedropper')}
          className={`w-12 h-12 flex items-center justify-center transition-all ${
            currentTool === 'eyedropper'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          } rounded`}
          title="Eyedropper"
        >
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M20.71 5.63l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-3.12 3.12-1.23-1.21c-.39-.39-1.02-.38-1.41 0-.39.39-.39 1.02 0 1.41l.72.72-8.77 8.77c-.1.1-.15.22-.15.36v4.04c0 .28.22.5.5.5h4.04c.13 0 .26-.05.35-.15l8.77-8.77.72.72c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41l-1.22-1.22 3.12-3.12c.4-.4.4-1.03.01-1.42zM5.04 19.5l-1.5-1.5h1.5v1.5zm3.5 0l-1.5-1.5h1.5v1.5zm3.5 0l-1.5-1.5h1.5v1.5zm3.5 0l-1.5-1.5h1.5v1.5zm3.5 0l-1.5-1.5h1.5v1.5z"/>
            <circle cx="18" cy="6" r="1.5" fill="white"/>
          </svg>
        </button>
        
        <div className="w-10 h-px bg-gray-700 my-2" />
        
        {/* Color Picker */}
        <div className="flex flex-col items-center gap-2">
          <input
            type="color"
            value={color}
            onChange={handleColorChange}
            className="w-10 h-10 rounded border-2 border-gray-600 cursor-pointer bg-gray-800"
            title="Color Picker"
          />
          <div className="flex flex-col items-center gap-1">
            <input
              type="range"
              min="1"
              max="50"
              value={brushSize}
              onChange={handleBrushSizeChange}
              className="w-10"
              title="Brush Size"
              style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
            />
            <span className="text-xs text-gray-400">{brushSize}</span>
          </div>
        </div>
      </div>

      {/* Docked Layers Panel - Left side, next to toolbar */}
      <div className="w-64 bg-gray-900 border-r border-gray-700 flex flex-col h-screen">
        {/* Title Bar */}
        <div className="bg-gray-800 border-b border-gray-700 px-3 py-2">
          <h3 className="text-sm font-semibold text-gray-300">Layers</h3>
        </div>
        
        {/* Layers List */}
        <div className="flex-1 overflow-y-auto p-2">
          {layers.map((layer) => (
            <div
              key={layer.id}
              onClick={() => setActiveLayerId(layer.id)}
              className={`mb-1 p-2 rounded cursor-pointer transition-colors ${
                activeLayerId === layer.id
                  ? 'bg-blue-600'
                  : 'bg-gray-800 hover:bg-gray-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleLayerVisibility(layer.id);
                  }}
                  className="text-gray-400 hover:text-white text-sm"
                >
                  {layer.visible ? '👁️' : '👁️‍🗨️'}
                </button>
                <span className="text-xs text-gray-300 flex-1">{layer.name}</span>
                {layers.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteLayer(layer.id);
                    }}
                    className="text-red-400 hover:text-red-300 text-xs font-bold"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        
        {/* Add Layer Button */}
        <div className="p-2 border-t border-gray-700">
          <button
            onClick={addLayer}
            className="w-full px-3 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors"
          >
            + Add Layer
          </button>
        </div>
      </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 gap-4">
        {/* Prompt Box - Half Size */}
        <div className="bg-gray-700 rounded-lg shadow-lg p-3 border border-gray-600 w-full max-w-md">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-xs font-medium text-gray-400 mb-0.5 block">
                Today's Prompt:
              </label>
              <p className="text-lg font-bold text-white">{prompt || 'Loading...'}</p>
            </div>
          </div>
        </div>

        {/* Canvas Container */}
        <div className="bg-white rounded-lg shadow-2xl p-1 border border-gray-600 inline-block">
          <canvas 
            ref={canvasRef} 
            className=""
            style={{ 
              display: 'block', 
              touchAction: 'none', 
              cursor: currentTool === 'pen' || currentTool === 'brush' || currentTool === 'eraser' ? 'crosshair' : 'default',
            }}
            width={canvasSize}
            height={canvasSize}
          />
        </div>
      </div>

      {/* Post Button */}
      <button
        onClick={handlePost}
        disabled={!hasDrawing || submitting}
        className="fixed bottom-8 right-8 px-6 py-3 bg-green-500 text-white rounded-lg shadow-lg hover:bg-green-600 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed z-50"
      >
        {submitting ? 'Posting...' : 'Post'}
      </button>
    </div>
  );
}

