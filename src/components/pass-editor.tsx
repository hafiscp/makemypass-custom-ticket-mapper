"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Upload, Download, Eye, Copy, Check, Move, ChevronsUpDown, Hash, Type, Palette, FileJson, Settings, QrCode } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const RESIZE_HANDLE_SIZE = 8;

const EventPassEditor = () => {
  const [image, setImage] = useState(null);
  const [orientation, setOrientation] = useState('');
  const [jsonConfig, setJsonConfig] = useState(null);
  const [testData, setTestData] = useState({});
  const [activeField, setActiveField] = useState(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [dragMode, setDragMode] = useState(false);
  const [dragging, setDragging] = useState(null);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const [fieldBounds, setFieldBounds] = useState([]);

  const defaultTemplates = {
    horizontal: {
      qr: {
        border: "1",
        box_size: "11",
        position: "222,561"
      },
      content: [
        {
          text: "{{name}}",
          max_len: "51",
          position: "606,645",
          font_size: "45",
          font_type: "Gilroy-Medium.ttf",
          max_lines: "2",
          font_color: "white"
        },
        {
          text: "{{ticket_code}}",
          max_len: "51",
          position: "606,793",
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
      const template = JSON.parse(JSON.stringify(defaultTemplates[orientation]));
      setJsonConfig(template);
      const initialTestData = {};
      template.content.forEach(field => {
        const key = field.text.replace(/[{}]/g, '');
        initialTestData[key] = key === 'name' ? 'John Doe' : 'TKT123456';
      });
      initialTestData['invite_code'] = 'INVITE12345';
      setTestData(initialTestData);
    }
  }, [orientation, jsonConfig, defaultTemplates]);

  useEffect(() => {
    if (imageRef.current) {
      drawCanvas();
    }
  }, [image, jsonConfig, testData, previewMode, activeField, dragging, dragMode]);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          imageRef.current = img;
          setImage(event.target.result); // This will trigger re-render and useEffect
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const getCanvasCoordinates = (e) => {
    const canvas = canvasRef.current;
    if(!canvas) return { x: 0, y: 0, cursor: 'default' };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const event = e.touches ? e.touches[0] : e;
    const x = Math.round((event.clientX - rect.left) * scaleX);
    const y = Math.round((event.clientY - rect.top) * scaleY);
    
    let cursor = 'default';
    if (dragMode) {
        cursor = 'move'; // Default to move cursor in drag mode

        // Check for resize handles on QR code
        if (activeField === 'qr' && jsonConfig.qr) {
            const [qrX, qrY] = jsonConfig.qr.position.split(',').map(Number);
            const qrSize = parseInt(jsonConfig.qr.box_size) * 10;
            const handleOffset = RESIZE_HANDLE_SIZE;

            // Top-left
            if (x >= qrX - handleOffset && x <= qrX + handleOffset && y >= qrY - handleOffset && y <= qrY + handleOffset) cursor = 'nwse-resize';
            // Top-right
            else if (x >= qrX + qrSize - handleOffset && x <= qrX + qrSize + handleOffset && y >= qrY - handleOffset && y <= qrY + handleOffset) cursor = 'nesw-resize';
            // Bottom-left
            else if (x >= qrX - handleOffset && x <= qrX + handleOffset && y >= qrY + qrSize - handleOffset && y <= qrY + qrSize + handleOffset) cursor = 'nesw-resize';
            // Bottom-right
            else if (x >= qrX + qrSize - handleOffset && x <= qrX + qrSize + handleOffset && y >= qrY + qrSize - handleOffset && y <= qrY + qrSize + handleOffset) cursor = 'nwse-resize';
        }
    }
    return { x, y, cursor };
  };

  const handleCanvasMouseDown = (e) => {
    if (!dragMode) return;
    const { x, y } = getCanvasCoordinates(e);

    // Check for QR code resize first
    if (jsonConfig.qr) {
        const [qrX, qrY] = jsonConfig.qr.position.split(',').map(Number);
        const qrSize = parseInt(jsonConfig.qr.box_size) * 10;
        const handleOffset = RESIZE_HANDLE_SIZE;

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

    // Check if clicking on QR code for dragging
    if (jsonConfig.qr) {
      const [qrX, qrY] = jsonConfig.qr.position.split(',').map(Number);
      const qrSize = parseInt(jsonConfig.qr.box_size) * 10;
      if (x >= qrX && x <= qrX + qrSize && y >= qrY && y <= qrY + qrSize) {
        setDragging({ type: 'qr', offsetX: x - qrX, offsetY: y - qrY });
        setActiveField('qr');
        return;
      }
    }

    // Check if clicking on any content field for dragging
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

  const handleCanvasMouseMove = (e) => {
    if (!dragging) {
        const { cursor } = getCanvasCoordinates(e);
        if (canvasRef.current) {
            canvasRef.current.style.cursor = cursor;
        }
        return;
    }

    const { x, y } = getCanvasCoordinates(e);
    const updatedConfig = JSON.parse(JSON.stringify(jsonConfig));

    if (dragging.type === 'qr') {
      const newX = x - dragging.offsetX;
      const newY = y - dragging.offsetY;
      updatedConfig.qr.position = `${newX},${newY}`;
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
    } else if (dragging.type === 'content') {
      const newX = x - dragging.offsetX;
      const newY = y - dragging.offsetY;
      updatedConfig.content[dragging.index].position = `${newX},${newY}`;
    }
    setJsonConfig(updatedConfig);
  };

  const handleCanvasMouseUp = () => {
    setDragging(null);
  };

  const getTextColor = (colorName) => {
    const colorMap = {
      'white': '#FFFFFF', 'black': '#000000', 'red': '#FF0000', 'blue': '#0000FF',
      'green': '#00FF00', 'yellow': '#FFFF00', 'gray': '#808080', 'grey': '#808080'
    };
    return colorMap[colorName?.toLowerCase()] || colorName || '#000000';
  };

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || !imageRef.current) return;
    const ctx = canvas.getContext('2d');
    const img = imageRef.current;
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    if (!jsonConfig) return;
    const bounds = [];

    // Draw content fields
    if (jsonConfig.content && Array.isArray(jsonConfig.content)) {
      jsonConfig.content.forEach((field, index) => {
        try {
          const [x, y] = field.position.split(',').map(Number);
          const fontSize = parseInt(field.font_size);
          const fontColor = getTextColor(field.font_color);
          ctx.font = `bold ${fontSize}px Arial`;
          ctx.fillStyle = fontColor;
          const key = field.text.replace(/[{}]/g, '');
          const text = previewMode ? (testData[key] || field.text) : field.text;
          const metrics = ctx.measureText(text);
          bounds.push({ x: x - 5, y: y, width: metrics.width + 10, height: fontSize + 10 });
          ctx.fillText(text, x, y);

          if (dragMode) {
            const isActive = activeField === index;
            const isDraggingThis = dragging?.type === 'content' && dragging?.index === index;
            ctx.strokeStyle = isDraggingThis ? 'hsl(var(--primary))' : (isActive ? 'hsl(var(--accent))' : 'rgba(239, 68, 68, 0.7)');
            ctx.lineWidth = isDraggingThis ? 4 : 2;
            ctx.setLineDash([6, 6]);
            ctx.strokeRect(x - 5, y - fontSize - 5, metrics.width + 10, fontSize + 15);
            ctx.setLineDash([]);
            ctx.fillStyle = isDraggingThis ? 'hsl(var(--primary))' : (isActive ? 'hsl(var(--accent))' : 'rgba(239, 68, 68, 0.7)');
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, 2 * Math.PI);
            ctx.fill();
          }
        } catch (error) {
          console.error('Error drawing field:', error);
        }
      });
    }

    setFieldBounds(bounds);

    // Draw QR code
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
            ctx.strokeStyle = isDraggingThis ? 'hsl(var(--primary))' : (isActive ? 'hsl(var(--accent))' : 'rgba(34, 197, 94, 0.7)');
            ctx.lineWidth = isDraggingThis ? 4 : 2;
            ctx.setLineDash([6, 6]);
            ctx.strokeRect(qrX, qrY, qrSize, qrSize);
            ctx.setLineDash([]);
            ctx.fillStyle = isDraggingThis ? 'hsl(var(--primary))' : (isActive ? 'hsl(var(--accent))' : 'rgba(34, 197, 94, 0.9)');
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('QR', qrX + qrSize/2, qrY + qrSize/2 + 6);
            ctx.beginPath();
            ctx.arc(qrX, qrY, 5, 0, 2 * Math.PI);
            ctx.fill();
            
            // Draw resize handles if QR is active
            if(isActive) {
                const handleSize = RESIZE_HANDLE_SIZE;
                ctx.fillStyle = 'hsl(var(--primary))';
                ctx.strokeStyle = 'hsl(var(--card))';
                ctx.lineWidth = 2;
                // tl, tr, bl, br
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
  };

  const updateFieldProperty = (index, property, value) => {
    const updatedConfig = JSON.parse(JSON.stringify(jsonConfig));
    updatedConfig.content[index][property] = value;
    setJsonConfig(updatedConfig);
  };

  const updateQRProperty = (property, value) => {
    const updatedConfig = JSON.parse(JSON.stringify(jsonConfig));
    updatedConfig.qr[property] = value;
    setJsonConfig(updatedConfig);
  };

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
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    imageRef.current = null;
  }

  return (
    <div className="bg-background text-foreground min-h-screen">
      <header className="sticky top-0 z-20 bg-background/80 backdrop-blur-sm border-b">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
                <div className="flex items-center gap-3">
                    <FileJson className="text-primary h-7 w-7" />
                    <h1 className="text-xl font-bold tracking-tighter">PassForge</h1>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant={dragMode ? "default" : "outline"} size="sm" onClick={() => { setDragMode(!dragMode); setPreviewMode(false); if (dragMode) setActiveField(null); }}>
                        <Move /> {dragMode ? 'Drag Mode: ON' : 'Drag Mode'}
                    </Button>
                    <Button variant={previewMode ? "secondary" : "outline"} size="sm" onClick={() => { setPreviewMode(!previewMode); setDragMode(false); }}>
                        <Eye /> {previewMode ? 'Previewing' : 'Edit Mode'}
                    </Button>
                </div>
            </div>
        </div>
      </header>

      <main className="container mx-auto p-4 sm:px-6 lg:px-8 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Panel - Configuration */}
          <aside className="lg:col-span-4 xl:col-span-3 space-y-6">
            <Accordion type="multiple" defaultValue={['item-1', 'item-2', 'item-3', 'item-4']} className="w-full">
              {/* Upload Section */}
              <AccordionItem value="item-1">
                <AccordionTrigger className="text-base font-semibold">
                    <div className="flex items-center gap-3">
                        <Upload className="h-5 w-5" /> Upload Design
                    </div>
                </AccordionTrigger>
                <AccordionContent className="pt-4">
                  <label htmlFor="image-upload" className="block border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary transition cursor-pointer bg-card">
                    <Upload className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
                    <p className="text-sm font-medium text-foreground">Click to upload image</p>
                    <p className="text-xs text-muted-foreground mt-1">PNG, JPG, WEBP recommended</p>
                  </label>
                  <input id="image-upload" type="file" accept="image/*" onChange={handleImageUpload} className="hidden"/>
                  {image && (
                    <Button onClick={resetEditor} variant="outline" className="mt-4 w-full">Clear & Reset</Button>
                  )}
                </AccordionContent>
              </AccordionItem>

              {/* Orientation Selection */}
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
                      {Object.keys(testData).map((key) => {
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
                            {jsonConfig.content.map((field, index) => {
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

          {/* Right Panel - Canvas Preview & JSON Output */}
          <div className="lg:col-span-8 xl:col-span-9">
            <div className="sticky top-[calc(theme(spacing.16)+theme(spacing.6))]">
                <div className="bg-card border rounded-xl shadow-sm">
                    <div className="p-4 border-b flex justify-between items-center">
                      <h2 className="text-lg font-semibold flex items-center gap-3"><Eye className="h-5 w-5" /> Preview</h2>
                      {jsonConfig && (
                        <div className="flex gap-2 items-center">
                          <Button onClick={copyJSON} variant="outline" size="sm" >
                            {copied ? <Check /> : <Copy />} {copied ? 'Copied' : 'Copy JSON'}
                          </Button>
                          <Button onClick={exportJSON} size="sm">
                            <Download /> Export JSON
                          </Button>
                        </div>
                      )}
                    </div>
                    <div className="p-4 bg-muted/40 overflow-auto flex justify-center items-center min-h-[400px] lg:min-h-[600px] xl:min-h-[700px]">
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
                              className={`bg-white shadow-2xl rounded-lg`}
                              style={{ maxWidth: '100%', height: 'auto', maxHeight: '70vh' }}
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
                            <p className="text-sm font-medium text-center text-primary">
                                <strong>Drag Mode Active:</strong> Click and drag elements to reposition. Drag corner handles on the Invite Code to resize.
                            </p>
                        </div>
                    )}
                </div>

                {jsonConfig && (
                    <div className="mt-6">
                        <Accordion type="single" collapsible>
                            <AccordionItem value="json-output">
                                <AccordionTrigger className="text-base font-semibold bg-card border rounded-lg px-4 py-3 shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <FileJson className="h-5 w-5" /> View Generated JSON
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="mt-2">
                                    <pre className="bg-card text-foreground border rounded-lg p-4 overflow-auto text-sm max-h-96">
                                        {JSON.stringify(jsonConfig, null, 2)}
                                    </pre>
                                </AccordionContent>
                            </AccordionItem>
                        </Accordion>
                    </div>
                )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

const FieldInput = ({ label, ...props }) => (
  <div>
    <Label htmlFor={props.id || props.name} className="text-muted-foreground">{label}</Label>
    <Input id={props.id || props.name} {...props} />
  </div>
);

export default EventPassEditor;
