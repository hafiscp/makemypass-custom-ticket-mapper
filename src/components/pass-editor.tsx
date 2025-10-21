
"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Upload, Download, Eye, Copy, Check, Move, ChevronsUpDown, Hash, Settings, QrCode, Info, Pencil } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useIsMobile } from "@/hooks/use-mobile";
import { ThemeToggle } from '@/components/theme-toggle';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const RESIZE_HANDLE_SIZE = 12;
const ALIGNMENT_THRESHOLD = 5;

const Logo = () => (
    <div className="flex items-center gap-2">
      <div className="relative">
        <svg
          width="32"
          height="32"
          viewBox="0 0 100 60"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-7 w-auto"
        >
          <path
            d="M92 0H8C3.58172 0 0 3.58172 0 8V22C3.31371 22 6 24.6863 6 28V32C6 35.3137 3.31371 38 0 38V52C0 56.4183 3.58172 60 8 60H92C96.4183 60 100 56.4183 100 52V38C96.6863 38 94 35.3137 94 32V28C94 24.6863 96.6863 22 100 22V8C100 3.58172 96.4183 0 92 0Z"
            className="fill-primary"
          />
          <path
            d="M50 8V52"
            stroke="hsl(var(--primary-foreground))"
            strokeOpacity="0.5"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="5 5"
          />
        </svg>
        <Pencil className="absolute -bottom-1 -right-1 h-4 w-4 text-primary-foreground bg-primary rounded-full p-0.5" />
      </div>
      <h1 className="text-xl font-bold tracking-tighter">MMP Ticket Editor</h1>
    </div>
);


const EventPassEditor = () => {
  const [image, setImage] = useState<string | null>(null);
  const [orientation, setOrientation] = useState('');
  const [jsonConfig, setJsonConfig] = useState<any>(null);
  const [testData, setTestData] = useState<any>({});
  const [activeField, setActiveField] = useState<number | string | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [dragMode, setDragMode] = useState(false);
  const [dragging, setDragging] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [fieldBounds, setFieldBounds] = useState<any[]>([]);
  const isMobile = useIsMobile();
  const [alignmentGuides, setAlignmentGuides] = useState<any[]>([]);

  const defaultTemplates = {
    horizontal: {
      qr: {
        border: "1",
        box_size: "11",
        position: "195,541"
      },
      content: [
        {
          text: "{{name}}",
          max_len: "51",
          position: "609,685",
          font_size: "45",
          font_type: "Gilroy-Medium.ttf",
          max_lines: "2",
          font_color: "white"
        },
        {
          text: "{{ticket_code}}",
          max_len: "51",
          position: "606,833",
          font_size: "45",
          font_type: "Gilroy-Medium.ttf",
          max_lines: "2",
          font_color: "white"
        }
      ],
      file_path: "event/{event_id}/ticket_template/{file_name}"
    },
    vertical: {
      qr: {
        border: "1",
        box_size: "11",
        position: "595,1323"
      },
      content: [
        {
          text: "{{name}}",
          max_len: "16",
          position: "228,1360",
          font_size: "43",
          font_type: "Gilroy-Medium.ttf",
          max_lines: "2",
          font_color: "white"
        },
        {
          text: "{{ticket_code}}",
          max_len: "12",
          position: "228,1515",
          font_size: "43",
          font_type: "Gilroy-Medium.ttf",
          max_lines: "2",
          font_color: "white"
        }
      ],
      file_path: "event/{event_id}/ticket_template/{file_name}"
    }
  };

  useEffect(() => {
    if (orientation && !jsonConfig) {
      const template = JSON.parse(JSON.stringify(defaultTemplates[orientation as keyof typeof defaultTemplates]));
      setJsonConfig(template);
      const initialTestData: { [key: string]: string } = {};
      template.content.forEach((field: { text: string; }) => {
        const key = field.text.replace(/[{}]/g, '');
        initialTestData[key] = key === 'name' ? 'John Doe' : 'TKT123456';
      });
      setTestData(initialTestData);
    }
  }, [orientation, jsonConfig, defaultTemplates]);

  useEffect(() => {
    if (imageRef.current) {
      drawCanvas();
    }
  }, [image, jsonConfig, testData, previewMode, activeField, dragging, dragMode, isMobile, alignmentGuides]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          imageRef.current = img;
          setImage(event.target?.result as string); 
        };
        img.src = event.target.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const getCanvasCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if(!canvas || !e) return { x: 0, y: 0, cursor: 'default' };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const event = 'touches' in e ? e.touches[0] : e;
    const x = Math.round((event.clientX - rect.left) * scaleX);
    const y = Math.round((event.clientY - rect.top) * scaleY);
    
    let cursor = 'default';
    if (dragMode) {
        cursor = 'move';
        const handleOffset = RESIZE_HANDLE_SIZE * 1.5;

        // Check QR resize handles
        if (activeField === 'qr' && jsonConfig.qr) {
            const [qrX, qrY] = jsonConfig.qr.position.split(',').map(Number);
            const qrSize = parseInt(jsonConfig.qr.box_size) * 10;
            if (x >= qrX - handleOffset && x <= qrX + handleOffset && y >= qrY - handleOffset && y <= qrY + handleOffset) cursor = 'nwse-resize';
            else if (x >= qrX + qrSize - handleOffset && x <= qrX + qrSize + handleOffset && y >= qrY - handleOffset && y <= qrY + handleOffset) cursor = 'nesw-resize';
            else if (x >= qrX - handleOffset && x <= qrX + handleOffset && y >= qrY + qrSize - handleOffset && y <= qrY + qrSize + handleOffset) cursor = 'nesw-resize';
            else if (x >= qrX + qrSize - handleOffset && x <= qrX + qrSize + handleOffset && y >= qrY + qrSize - handleOffset && y <= qrY + qrSize + handleOffset) cursor = 'nwse-resize';
        }

        // Check text field resize handle
        if (typeof activeField === 'number' && fieldBounds[activeField]) {
            const bound = fieldBounds[activeField];
            if (x >= bound.x + bound.width - handleOffset && x <= bound.x + bound.width + handleOffset && y >= bound.y - bound.height - handleOffset && y <= bound.y + handleOffset) {
              cursor = 'ew-resize';
            }
        }
    }
    return { x, y, cursor };
  };

  const handleCanvasMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    if (!dragMode) return;
    e.preventDefault();
    const { x, y } = getCanvasCoordinates(e);

    // Check for QR resize
    if (jsonConfig.qr) {
        const [qrX, qrY] = jsonConfig.qr.position.split(',').map(Number);
        const qrSize = parseInt(jsonConfig.qr.box_size) * 10;
        const handleOffset = RESIZE_HANDLE_SIZE * 1.5;

        let resizeHandle = null;
        if (x >= qrX - handleOffset && x <= qrX + handleOffset && y >= qrY - handleOffset && y <= qrY + handleOffset) resizeHandle = 'tl';
        else if (x >= qrX + qrSize - handleOffset && x <= qrX + qrSize + handleOffset && y >= qrY - handleOffset && y <= qrY + handleOffset) resizeHandle = 'tr';
        else if (x >= qrX - handleOffset && x <= qrX + handleOffset && y >= qrY + qrSize - handleOffset && y <= qrY + qrSize + handleOffset) resizeHandle = 'bl';
        else if (x >= qrX + qrSize - handleOffset && x <= qrX + qrSize + handleOffset && y >= qrY + qrSize - handleOffset && y <= qrY + qrSize + handleOffset) resizeHandle = 'br';

        if (resizeHandle) {
            setDragging({ type: 'qr-resize', handle: resizeHandle, startX: x, startY: y, startSize: qrSize, startPos: {x: qrX, y: qrY} });
            setActiveField('qr');
            return;
        }
    }

    // Check for text field resize
    if (typeof activeField === 'number' && fieldBounds[activeField]) {
        const bound = fieldBounds[activeField];
        const handleOffset = RESIZE_HANDLE_SIZE * 1.5;
        if (x >= bound.x + bound.width - handleOffset && x <= bound.x + bound.width + handleOffset && y >= bound.y - bound.height - handleOffset && y <= bound.y + handleOffset) {
            setDragging({ type: 'content-resize', index: activeField, startX: x, startWidth: bound.width });
            return;
        }
    }

    // Check for QR move
    if (jsonConfig.qr) {
      const [qrX, qrY] = jsonConfig.qr.position.split(',').map(Number);
      const qrSize = parseInt(jsonConfig.qr.box_size) * 10;
      if (x >= qrX && x <= qrX + qrSize && y >= qrY && y <= qrY + qrSize) {
        setDragging({ type: 'qr', offsetX: x - qrX, offsetY: y - qrY });
        setActiveField('qr');
        return;
      }
    }

    // Check for text field move
    for (let i = fieldBounds.length - 1; i >= 0; i--) {
      const bound = fieldBounds[i];
      if (x >= bound.x && x <= bound.x + bound.width && y >= bound.y - bound.height && y <= bound.y) {
        const [fieldX, fieldY] = jsonConfig.content[i].position.split(',').map(Number);
        setDragging({ type: 'content', index: i, offsetX: x - fieldX, offsetY: y - fieldY });
        setActiveField(i);
        return;
      }
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!dragging) {
        const canvas = canvasRef.current;
        if (canvas) {
            const { cursor } = getCanvasCoordinates(e);
            canvas.style.cursor = cursor;
        }
        return;
    }
    e.preventDefault();

    const { x, y } = getCanvasCoordinates(e);
    
    setJsonConfig((currentConfig: any) => {
        const updatedConfig = JSON.parse(JSON.stringify(currentConfig));

        if (dragging.type === 'content' || dragging.type === 'qr') {
            let newX = x - dragging.offsetX;
            let newY = y - dragging.offsetY;

            // --- Alignment Guide Logic ---
            const guides: any[] = [];
            const currentBound = getCurrentDraggingBound(newX, newY); // Pass new coords
            if (currentBound) {
                const otherBounds = getAllBounds().filter(b => b.id !== currentBound.id);
                for (const other of otherBounds) {
                    // Check horizontal alignment
                    if (Math.abs(other.top - currentBound.top) < ALIGNMENT_THRESHOLD) { guides.push({type: 'h', y: other.top}); newY = other.top + dragging.offsetY - (currentBound.top - newY); }
                    if (Math.abs(other.bottom - currentBound.bottom) < ALIGNMENT_THRESHOLD) { guides.push({type: 'h', y: other.bottom}); newY = other.bottom - currentBound.height + dragging.offsetY - (currentBound.top - newY); }
                    if (Math.abs(other.cy - currentBound.cy) < ALIGNMENT_THRESHOLD) { guides.push({type: 'h', y: other.cy}); newY = other.cy - currentBound.height / 2 + dragging.offsetY - (currentBound.top - newY); }
                    
                    // Check vertical alignment
                    if (Math.abs(other.left - currentBound.left) < ALIGNMENT_THRESHOLD) { guides.push({type: 'v', x: other.left}); newX = other.left + dragging.offsetX - (currentBound.left - newX); }
                    if (Math.abs(other.right - currentBound.right) < ALIGNMENT_THRESHOLD) { guides.push({type: 'v', x: other.right}); newX = other.right - currentBound.width + dragging.offsetX - (currentBound.left - newX); }
                    if (Math.abs(other.cx - currentBound.cx) < ALIGNMENT_THRESHOLD) { guides.push({type: 'v', x: other.cx}); newX = other.cx - currentBound.width / 2 + dragging.offsetX - (currentBound.left - newX); }
                }
            }
            setAlignmentGuides(guides);

            if (dragging.type === 'content') {
                updatedConfig.content[dragging.index].position = `${Math.round(newX)},${Math.round(newY)}`;
            } else if (dragging.type === 'qr') {
                updatedConfig.qr.position = `${Math.round(newX)},${Math.round(newY)}`;
            }

        } else if (dragging.type === 'qr-resize') {
            const dx = x - dragging.startX;
            const dy = y - dragging.startY;
            let newSize = dragging.startSize;
            let newX = dragging.startPos.x;
            let newY = dragging.startPos.y;

            switch(dragging.handle) {
                case 'br':
                    newSize = Math.max(20, dragging.startSize + Math.max(dx, dy));
                    break;
                case 'tl':
                    newSize = Math.max(20, dragging.startSize - Math.max(dx, dy));
                    newX = dragging.startPos.x + (dragging.startSize - newSize);
                    newY = dragging.startPos.y + (dragging.startSize - newSize);
                    break;
                case 'tr':
                    newSize = Math.max(20, dragging.startSize + dx, dragging.startSize - dy);
                    newY = dragging.startPos.y + (dragging.startSize - newSize);
                    break;
                case 'bl':
                    newSize = Math.max(20, dragging.startSize - dx, dragging.startSize + dy);
                    newX = dragging.startPos.x + (dragging.startSize - newSize);
                    break;
            }
            updatedConfig.qr.position = `${Math.round(newX)},${Math.round(newY)}`;
            updatedConfig.qr.box_size = (newSize / 10).toFixed(1);

        } else if (dragging.type === 'content-resize') {
            const dx = x - dragging.startX;
            const newWidth = Math.max(20, dragging.startWidth + dx);
            const field = updatedConfig.content[dragging.index];
            const charWidth = parseInt(field.font_size) * 0.6; // Approximation
            field.max_len = Math.round(newWidth / charWidth).toString();
        }
        return updatedConfig;
    });
  };
  
  const handleCanvasMouseUp = () => {
    setDragging(null);
    setAlignmentGuides([]);
  };

  const getTextColor = (colorName: string) => {
    const colorMap: { [key: string]: string } = {
      'white': '#FFFFFF', 'black': '#000000', 'red': '#FF0000', 'blue': '#0000FF',
      'green': '#00FF00', 'yellow': '#FFFF00', 'gray': '#808080', 'grey': '#808080'
    };
    return colorMap[colorName?.toLowerCase()] || colorName || '#000000';
  };

  const getAllBounds = () => {
    const allBounds: any[] = [];
    if (!jsonConfig) return allBounds;

    if (jsonConfig.qr && jsonConfig.qr.position) {
        const [x, y] = jsonConfig.qr.position.split(',').map(Number);
        const size = parseFloat(jsonConfig.qr.box_size) * 10;
        allBounds.push({
            id: 'qr', type: 'qr', left: x, top: y, right: x + size, bottom: y + size,
            width: size, height: size, cx: x + size / 2, cy: y + size / 2
        });
    }

    if (jsonConfig.content && fieldBounds) {
        jsonConfig.content.forEach((field:any, index:number) => {
            const bound = fieldBounds[index];
            if (bound) {
              allBounds.push({
                  id: index, type: 'content', left: bound.x, top: bound.y - bound.height, right: bound.x + bound.width, bottom: bound.y,
                  width: bound.width, height: bound.height, cx: bound.x + bound.width / 2, cy: bound.y - bound.height / 2
              });
            }
        });
    }
    return allBounds;
  };

  const getCurrentDraggingBound = (currentX: number, currentY: number) => {
      if (!dragging) return null;
      if (dragging.type.startsWith('qr')) {
          const size = parseFloat(jsonConfig.qr.box_size) * 10;
          return { id: 'qr', left: currentX, top: currentY, right: currentX + size, bottom: currentY + size, width: size, height: size, cx: currentX + size/2, cy: currentY + size/2 };
      }
      if (dragging.type === 'content') {
          const bound = fieldBounds[dragging.index];
          if(!bound) return null;
          return { id: dragging.index, left: currentX, top: currentY - bound.height, right: currentX + bound.width, bottom: currentY, width: bound.width, height: bound.height, cx: currentX + bound.width/2, cy: currentY - bound.height/2 };
      }
      return null;
  };


  const drawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || !imageRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = imageRef.current;
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    if (!jsonConfig) return;
    const newFieldBounds: any[] = [];

    if (jsonConfig.content && Array.isArray(jsonConfig.content)) {
      jsonConfig.content.forEach((field: any, index: number) => {
        try {
          const [x, y] = field.position.split(',').map(Number);
          const fontSize = parseInt(field.font_size);
          const fontColor = getTextColor(field.font_color);
          ctx.font = `bold ${fontSize}px Arial`;
          ctx.fillStyle = fontColor;
          
          const textToMeasure = field.text;
          const charWidth = fontSize * 0.6; // Approximation
          let maxWidth;

          if (field.max_len && dragMode) {
            maxWidth = parseInt(field.max_len) * charWidth;
          } else {
             const metrics = ctx.measureText(textToMeasure);
             maxWidth = metrics.width;
          }
          
          newFieldBounds[index] = { x: x, y: y, width: maxWidth, height: fontSize };
          
          // Simple text wrapping logic for preview
          let line = '';
          let textY = y;
          const textToDraw = previewMode ? (testData[field.text.replace(/[{}]/g, '')] || field.text) : field.text;

          ctx.textBaseline = 'bottom';
          const lines = [];
          if (previewMode) {
              let currentLine = '';
              const words = textToDraw.split(' ');
              for (const word of words) {
                  const testLine = currentLine + word + ' ';
                  const metrics = ctx.measureText(testLine);
                  if (metrics.width > maxWidth && currentLine.length > 0) {
                      lines.push(currentLine.trim());
                      currentLine = word + ' ';
                  } else {
                      currentLine = testLine;
                  }
              }
              lines.push(currentLine.trim());
          } else {
              lines.push(textToDraw);
          }

          lines.forEach((line, lineIndex) => {
              ctx.fillText(line, x, y + (lineIndex * fontSize));
          });
          const totalHeight = lines.length * fontSize;


          if (dragMode) {
            const isActive = activeField === index;
            const isDraggingThis = dragging?.type === 'content' && dragging?.index === index;
            const handleSize = isMobile ? RESIZE_HANDLE_SIZE * 1.5 : RESIZE_HANDLE_SIZE;
            const strokeWidth = isMobile ? 4 : 2;

            ctx.strokeStyle = isDraggingThis ? 'hsl(var(--primary))' : (isActive ? 'hsl(var(--accent))' : 'rgba(239, 68, 68, 0.7)');
            ctx.lineWidth = isDraggingThis ? strokeWidth + 2 : strokeWidth;
            ctx.setLineDash([6, 6]);
            ctx.strokeRect(x - 5, y - fontSize - 5, maxWidth + 10, totalHeight + 10);
            ctx.setLineDash([]);
            
            ctx.fillStyle = isDraggingThis ? 'hsl(var(--primary))' : (isActive ? 'hsl(var(--accent))' : 'rgba(239, 68, 68, 0.7)');
            
            if (isMobile) {
                ctx.beginPath();
                ctx.arc(x, y - fontSize/2, handleSize / 1.5, 0, 2 * Math.PI);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(x, y - fontSize/2, 5, 0, 2 * Math.PI);
                ctx.fill();
            }

            // Resize handle
            if (isActive) {
                ctx.fillStyle = 'hsl(var(--primary))';
                ctx.strokeStyle = 'hsl(var(--card))';
                ctx.lineWidth = 2;
                ctx.fillRect(x + maxWidth - handleSize / 2, y + totalHeight / 2 - fontSize / 2 - handleSize / 2, handleSize, handleSize);
                ctx.strokeRect(x + maxWidth - handleSize / 2, y + totalHeight / 2 - fontSize/2 - handleSize/2, handleSize, handleSize);
            }
          }
        } catch (error) {
          console.error('Error drawing field:', error);
        }
      });
    }

    setFieldBounds(newFieldBounds);

    if (jsonConfig.qr && jsonConfig.qr.position) {
      try {
        const [qrX, qrY] = jsonConfig.qr.position.split(',').map(Number);
        const qrSize = Math.max(20, parseFloat(jsonConfig.qr.box_size) * 10);
        if (previewMode) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(qrX, qrY, qrSize, qrSize);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(qrX + qrSize * 0.2, qrY + qrSize * 0.2, qrSize * 0.6, qrSize * 0.6);
            ctx.fillStyle = '#000000';
            ctx.fillRect(qrX + qrSize * 0.35, qrY + qrSize * 0.35, qrSize * 0.3, qrSize * 0.3);
        } else if (dragMode) {
            const isActive = activeField === 'qr';
            const isDraggingThis = dragging?.type === 'qr' || dragging?.type === 'qr-resize';
            const strokeWidth = isMobile ? 4 : 2;

            ctx.strokeStyle = isDraggingThis ? 'hsl(var(--primary))' : (isActive ? 'hsl(var(--accent))' : 'rgba(34, 197, 94, 0.7)');
            ctx.lineWidth = isDraggingThis ? strokeWidth + 2 : strokeWidth;
            ctx.setLineDash([6, 6]);
            ctx.strokeRect(qrX, qrY, qrSize, qrSize);
            ctx.setLineDash([]);
            
            ctx.fillStyle = isDraggingThis ? 'hsl(var(--primary))' : (isActive ? 'hsl(var(--accent))' : 'rgba(34, 197, 94, 0.9)');
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('QR', qrX + qrSize/2, qrY + qrSize/2);

            const dragHandleSize = isMobile ? 12 : 5;
            ctx.beginPath();
            ctx.arc(qrX, qrY, dragHandleSize, 0, 2 * Math.PI);
            ctx.fill();
            
            if(isActive) {
                const handleSize = isMobile ? RESIZE_HANDLE_SIZE * 1.5 : RESIZE_HANDLE_SIZE;
                ctx.fillStyle = 'hsl(var(--primary))';
                ctx.strokeStyle = 'hsl(var(--card))';
                ctx.lineWidth = 2;
                const handles = [
                    [qrX, qrY], [qrX + qrSize, qrY], [qrX, qrY + qrSize], [qrX + qrSize, qrY + qrSize]
                ];
                handles.forEach(([hx, hy]) => {
                    ctx.fillRect(hx - handleSize / 2, hy - handleSize / 2, handleSize, handleSize);
                    ctx.strokeRect(hx - handleSize / 2, hy - handleSize / 2, handleSize, handleSize);
                });
            }
        }
      } catch (error) {
        console.error('Error drawing QR code:', error);
      }
    }
    
    // Draw alignment guides
    ctx.strokeStyle = 'hsl(var(--primary))';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    alignmentGuides.forEach(guide => {
        ctx.beginPath();
        if (guide.type === 'v') {
            ctx.moveTo(guide.x, 0);
            ctx.lineTo(guide.x, canvas.height);
        } else {
            ctx.moveTo(0, guide.y);
            ctx.lineTo(canvas.width, guide.y);
        }
        ctx.stroke();
    });
    ctx.setLineDash([]);
  };

  const updateFieldProperty = React.useCallback((index: number, property: string, value: string) => {
    setJsonConfig((currentConfig: any) => {
        const newConfig = JSON.parse(JSON.stringify(currentConfig));
        newConfig.content[index][property] = value;
        return newConfig;
    });
  }, []);

  const updateQRProperty = React.useCallback((property: string, value: string) => {
    setJsonConfig((currentConfig: any) => {
        const newConfig = JSON.parse(JSON.stringify(currentConfig));
        newConfig.qr[property] = value;
        return newConfig;
    });
  }, []);

  const exportJSON = () => {
    if(!jsonConfig) return;
    const jsonString = JSON.stringify(jsonConfig, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `event-pass-config-${orientation}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyJSON = () => {
    if(!jsonConfig) return;
    const jsonString = JSON.stringify(jsonConfig, null, 2);
    navigator.clipboard.writeText(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const resetEditor = () => {
    setImage(null);
    setOrientation('');
    setJsonConfig(null);
    setTestData({});
    setDragMode(false);
    setActiveField(null);
    setPreviewMode(false);
    if(canvasRef.current){
        const ctx = canvasRef.current.getContext('2d');
        ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    imageRef.current = null;
  }

  const FieldInput = React.memo(({ label, ...props }: {label:string} & React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <Label htmlFor={props.id || props.name} className="text-muted-foreground text-xs">{label}</Label>
      <Input id={props.id || props.name} {...props} />
    </div>
  ));
  FieldInput.displayName = 'FieldInput';


  return (
    <div className="bg-background text-foreground min-h-screen">
      <header className="sticky top-0 z-20 bg-background/80 backdrop-blur-sm border-b">
        <div className="container mx-auto px-4">
            <div className="flex justify-between items-center h-16">
                <Logo />
                <div className="flex items-center gap-1 sm:gap-2">
                    <ThemeToggle />
                    {image && (
                      <>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant={dragMode ? "default" : "outline"} size={isMobile ? "icon" : "sm"} onClick={() => { setDragMode(!dragMode); setPreviewMode(false); if (dragMode) setActiveField(null); }}>
                                  <Move />
                                  {!isMobile && (dragMode ? 'Drag: ON' : 'Drag Mode')}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{dragMode ? 'Disable Drag Mode' : 'Enable Drag Mode'}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>

                        <TooltipProvider>
                           <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant={previewMode ? "secondary" : "outline"} size={isMobile ? "icon" : "sm"} onClick={() => { setPreviewMode(!previewMode); setDragMode(false); }}>
                                    <Eye />
                                    {!isMobile && (previewMode ? 'Previewing' : 'Edit Mode')}
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{previewMode ? 'Switch to Edit Mode' : 'Switch to Preview Mode'}</p>
                              </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                      </>
                    )}
                </div>
            </div>
        </div>
      </header>

      <main className="container mx-auto p-4 mt-6">
        <div className={`grid grid-cols-1 ${image ? "lg:grid-cols-12" : "justify-items-center"} gap-8`}>
          <aside className={`${image ? "lg:col-span-4 xl:col-span-3" : "w-full max-w-md"} space-y-6`}>
              <Accordion type="multiple" defaultValue={['item-1', 'item-2']} className="w-full">
                <AccordionItem value="item-1">
                  <AccordionTrigger className="text-base font-semibold">
                      <div className="flex items-center gap-3">
                          <Upload className="h-5 w-5" /> Upload MMP Ticket Design
                      </div>
                  </AccordionTrigger>
                  <AccordionContent className="pt-4 space-y-4">
                    <label htmlFor="image-upload" className="block border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition cursor-pointer bg-card">
                      <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm font-medium text-foreground">Click to upload image</p>
                      <p className="text-xs text-muted-foreground mt-1">PNG, JPG, WEBP</p>
                    </label>
                    <input id="image-upload" type="file" accept="image/*" onChange={handleImageUpload} className="hidden"/>
                    
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Info className="h-4 w-4"/>
                        <span>
                            Need a template?{' '}
                            <a href="https://www.figma.com/community/file/1479803579083985156/make-my-pass-ticket-editor-for-free" 
                               target="_blank" 
                               rel="noopener noreferrer" 
                               className="text-primary underline hover:text-primary/80">
                                Get started on Figma
                            </a>
                        </span>
                    </div>

                    {image && (
                      <Button onClick={resetEditor} variant="outline" className="mt-4 w-full">Clear & Reset</Button>
                    )}
                  </AccordionContent>
                </AccordionItem>

                {image && !orientation && (
                  <AccordionItem value="item-2">
                      <AccordionTrigger className="text-base font-semibold">
                          <div className="flex items-center gap-3">
                              <ChevronsUpDown className="h-5 w-5" /> Select Orientation
                          </div>
                      </AccordionTrigger>
                      <AccordionContent className="pt-4">
                          <div className="grid grid-cols-2 gap-4">
                              <button onClick={() => setOrientation('horizontal')} className="p-4 border-2 bg-card border-border rounded-lg hover:border-primary transition group">
                                  <div className="w-full h-16 bg-muted rounded-md mb-2 group-hover:bg-primary/10"></div>
                                  <span className="text-sm font-medium text-foreground">Horizontal</span>
                              </button>
                              <button onClick={() => setOrientation('vertical')} className="p-4 border-2 bg-card border-border rounded-lg hover:border-primary transition group">
                                  <div className="w-2/3 mx-auto h-24 bg-muted rounded-md mb-2 group-hover:bg-primary/10"></div>
                                  <span className="text-sm font-medium text-foreground">Vertical</span>
                              </button>
                          </div>
                      </AccordionContent>
                  </AccordionItem>
                )}

                {jsonConfig && (
                  <>
                  <AccordionItem value="item-3">
                      <AccordionTrigger className="text-base font-semibold">
                          <div className="flex items-center gap-3">
                              <Hash className="h-5 w-5" /> Test Data
                          </div>
                      </AccordionTrigger>
                      <AccordionContent className="pt-4 space-y-4">
                        {Object.keys(testData).filter(key => key !== 'ticket_code').map((key) => {
                          const label = key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ');
                          return (
                            <div key={key}>
                              <Label htmlFor={`test-${key}`} className="text-muted-foreground">{label}</Label>
                              <Input id={`test-${key}`} type="text" value={testData[key] || ''}
                                onChange={(e) => setTestData({...testData, [key]: e.target.value})}
                                placeholder={`Enter test ${label}`} />
                            </div>
                          );
                        })}
                        <div>
                            <Label htmlFor="test-ticket_code" className="text-muted-foreground">Ticket Code</Label>
                            <Input id="test-ticket_code" type="text" value={testData['ticket_code'] || ''}
                              onChange={(e) => setTestData({...testData, ticket_code: e.target.value, invite_code: e.target.value })}
                              placeholder="Enter test Ticket Code" />
                          </div>
                      </AccordionContent>
                  </AccordionItem>
                  
                  <AccordionItem value="item-4">
                      <AccordionTrigger className="text-base font-semibold">
                          <div className="flex items-center gap-3">
                              <Settings className="h-5 w-5" /> Field Configuration
                          </div>
                      </AccordionTrigger>
                      <AccordionContent className="pt-2">
                          <Accordion type="multiple" defaultValue={['qr-config']} className="w-full">
                              {jsonConfig.qr && (
                                  <AccordionItem value="qr-config">
                                      <AccordionTrigger className={`font-semibold rounded-md px-3 ${activeField === 'qr' ? 'bg-secondary' : ''}`}><div className="flex items-center gap-2"><QrCode className="h-4 w-4"/> Invite Code</div></AccordionTrigger>
                                      <AccordionContent className="pt-4 px-1 space-y-4">
                                          <FieldInput label="Position (x,y)" value={jsonConfig.qr.position} onChange={(e) => updateQRProperty('position', e.target.value)} />
                                          <div className="grid grid-cols-2 gap-4">
                                            <FieldInput label="Box Size" type="number" step="0.1" value={jsonConfig.qr.box_size} onChange={(e) => updateQRProperty('box_size', e.target.value)} />
                                            <FieldInput label="Border" type="number" value={jsonConfig.qr.border} onChange={(e) => updateQRProperty('border', e.target.value)} />
                                          </div>
                                      </AccordionContent>
                                  </AccordionItem>
                              )}
                              {jsonConfig.content.map((field: any, index: number) => {
                                  const key = field.text.replace(/[{}]/g, '');
                                  const label = key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ');
                                  const [x, y] = (field.position || '0,0').split(',').map(Number);
                                  return (
                                  <AccordionItem key={index} value={`content-${index}`}>
                                      <AccordionTrigger className={`font-semibold rounded-md px-3 ${activeField === index ? 'bg-secondary' : ''}`}>{label}</AccordionTrigger>
                                      <AccordionContent className="pt-4 px-1 space-y-4">
                                          <div className="grid grid-cols-2 gap-4">
                                              <FieldInput label="X Position" type="number" value={x} onChange={(e) => updateFieldProperty(index, 'position', `${e.target.value},${y}`)} />
                                              <FieldInput label="Y Position" type="number" value={y} onChange={(e) => updateFieldProperty(index, 'position', `${x},${e.target.value}`)} />
                                          </div>
                                          <div className="grid grid-cols-2 gap-4">
                                              <FieldInput label="Font Size" type="number" value={field.font_size} onChange={(e) => updateFieldProperty(index, 'font_size', e.target.value)} />
                                              <FieldInput label="Max Length" type="number" value={field.max_len} onChange={(e) => updateFieldProperty(index, 'max_len', e.target.value)} />
                                          </div>
                                          <FieldInput label="Font Color" value={field.font_color} onChange={(e) => updateFieldProperty(index, 'font_color', e.target.value)} placeholder="e.g., white or #FFFFFF"/>
                                          <FieldInput label="Font Type" value={field.font_type} onChange={(e) => updateFieldProperty(index, 'font_type', e.target.value)} placeholder="e.g., Gilroy-Medium.ttf" />
                                      </AccordionContent>
                                  </AccordionItem>
                                  );
                              })}
                          </Accordion>
                      </AccordionContent>
                  </AccordionItem>
                  </>
                )}
              </Accordion>
          </aside>

          {image && (
            <div className="lg:col-span-8 xl:col-span-9">
              <div className="sticky top-[calc(theme(spacing.16)+theme(spacing.6))]">
                  <div className="bg-card border rounded-xl shadow-sm">
                      <div className="p-4 border-b flex justify-between items-center">
                        <h2 className="text-lg font-semibold flex items-center gap-3"><Eye className="h-5 w-5" /> Preview</h2>
                        {jsonConfig && (
                          <div className="flex gap-2 items-center">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button onClick={copyJSON} variant="outline" size={isMobile ? "icon" : "sm"} >
                                    {copied ? <Check /> : <Copy />} 
                                    {!isMobile && (copied ? 'Copied' : 'Copy JSON')}
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Copy JSON</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>

                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button onClick={exportJSON} size={isMobile ? "icon" : "sm"}>
                                    <Download />
                                    {!isMobile && 'Export JSON'}
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Export as .json file</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>

                          </div>
                        )}
                      </div>
                      <div className="p-4 bg-muted/40 overflow-auto flex justify-center items-center min-h-[400px] lg:min-h-[500px] xl:min-h-[600px]">
                          {image ? (
                              <canvas
                                ref={canvasRef}
                                onMouseDown={handleCanvasMouseDown}
                                onMouseMove={handleCanvasMouseMove}
                                onMouseUp={handleCanvasMouseUp}
                                onMouseLeave={handleCanvasMouseUp}
                                onTouchStart={handleCanvasMouseDown}
                                onTouchMove={handleCanvasMouseMove}
                                onTouchEnd={handleCanvasMouseUp}
                                className="bg-white shadow-2xl rounded-lg"
                                style={{ maxWidth: '100%', height: 'auto', maxHeight: '70vh', touchAction: 'none' }}
                              />
                          ) : (
                            <div className="text-center text-muted-foreground p-8">
                              <Upload className="w-16 h-16 mx-auto mb-4" />
                              <h3 className="font-semibold text-lg text-foreground">Awaiting Ticket Design</h3>
                              <p className="text-sm mt-1">Please upload an image to begin.</p>
                            </div>
                          )}
                      </div>

                      {dragMode && (
                          <div className="p-3 bg-primary/10 text-primary-foreground border-t">
                              <p className="text-xs sm:text-sm font-medium text-center text-primary">
                                  <strong>Drag Mode Active:</strong> Click and drag elements to reposition. Drag corners on the Invite Code to resize.
                              </p>
                          </div>
                      )}
                  </div>

                  {jsonConfig && (
                      <div className="mt-8 bg-card border rounded-xl shadow-sm">
                          <div className="p-4 border-b">
                              <h2 className="text-lg font-semibold">JSON Preview</h2>
                          </div>
                          <div className="p-4 bg-muted/40">
                              <pre className="text-sm bg-background p-4 rounded-lg overflow-auto max-h-96">
                                  {JSON.stringify(jsonConfig, null, 2)}
                              </pre>
                          </div>
                      </div>
                  )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default EventPassEditor;

    