
"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Upload, Download, Eye, MousePointer, Copy, Check, Move } from 'lucide-react';
import { Label } from "@/components/ui/label";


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
      setTestData(initialTestData);
    }
  }, [orientation, jsonConfig]);

  useEffect(() => {
    if (image && jsonConfig) {
      drawCanvas();
    }
  }, [image, jsonConfig, testData, previewMode, activeField, dragging]);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          imageRef.current = img;
          setImage(event.target.result);
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const getCanvasCoordinates = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = Math.round((e.clientX - rect.left) * scaleX);
    const y = Math.round((e.clientY - rect.top) * scaleY);
    return { x, y };
  };

  const handleCanvasMouseDown = (e) => {
    if (!dragMode) return;

    const { x, y } = getCanvasCoordinates(e);

    // Check if clicking on QR code
    if (jsonConfig.qr) {
      const [qrX, qrY] = jsonConfig.qr.position.split(',').map(Number);
      const qrSize = parseInt(jsonConfig.qr.box_size) * 10;
      
      if (x >= qrX && x <= qrX + qrSize && y >= qrY && y <= qrY + qrSize) {
        setDragging({ type: 'qr', offsetX: x - qrX, offsetY: y - qrY });
        setActiveField('qr');
        return;
      }
    }

    // Check if clicking on any content field
    for (let i = fieldBounds.length - 1; i >= 0; i--) {
      const bound = fieldBounds[i];
      if (x >= bound.x && x <= bound.x + bound.width && 
          y >= bound.y - bound.height && y <= bound.y) {
        const [fieldX, fieldY] = jsonConfig.content[i].position.split(',').map(Number);
        setDragging({ 
          type: 'content', 
          index: i, 
          offsetX: x - fieldX, 
          offsetY: y - fieldY 
        });
        setActiveField(i);
        return;
      }
    }
  };

  const handleCanvasMouseMove = (e) => {
    if (!dragging) return;

    const { x, y } = getCanvasCoordinates(e);
    const updatedConfig = JSON.parse(JSON.stringify(jsonConfig));

    if (dragging.type === 'qr') {
      const newX = x - dragging.offsetX;
      const newY = y - dragging.offsetY;
      updatedConfig.qr.position = `${newX},${newY}`;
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
      'white': '#FFFFFF',
      'black': '#000000',
      'red': '#FF0000',
      'blue': '#0000FF',
      'green': '#00FF00',
      'yellow': '#FFFF00',
      'gray': '#808080',
      'grey': '#808080'
    };
    return colorMap[colorName?.toLowerCase()] || colorName || '#000000';
  };

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || !imageRef.current || !jsonConfig) return;

    const ctx = canvas.getContext('2d');
    const img = imageRef.current;
    canvas.width = img.width;
    canvas.height = img.height;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    const bounds = [];

    // Draw content fields
    if (jsonConfig.content && Array.isArray(jsonConfig.content)) {
      jsonConfig.content.forEach((field, index) => {
        try {
          const [x, y] = field.position.split(',').map(Number);
          const fontSize = parseInt(field.font_size);
          const fontColor = getTextColor(field.font_color);
          
          ctx.font = `${fontSize}px Arial`;
          ctx.fillStyle = fontColor;
          
          const key = field.text.replace(/[{}]/g, '');
          const text = previewMode ? (testData[key] || field.text) : field.text;
          const metrics = ctx.measureText(text);
          
          // Store bounds for hit detection
          bounds.push({
            x: x - 5,
            y: y,
            width: metrics.width + 10,
            height: fontSize + 10
          });

          ctx.fillText(text, x, y);

          if (!previewMode || dragMode) {
            const isActive = activeField === index;
            const isDraggingThis = dragging?.type === 'content' && dragging?.index === index;
            
            ctx.strokeStyle = isDraggingThis ? '#f59e0b' : (isActive ? '#3b82f6' : '#ef4444');
            ctx.lineWidth = isDraggingThis ? 3 : 2;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(x - 5, y - fontSize, metrics.width + 10, fontSize + 10);
            ctx.setLineDash([]);

            // Draw drag handle
            if (dragMode) {
              ctx.fillStyle = isDraggingThis ? '#f59e0b' : (isActive ? '#3b82f6' : '#ef4444');
              ctx.fillRect(x - 5, y - fontSize - 5, 10, 10);
            }
          }
        } catch (error) {
          console.error('Error drawing field:', error);
        }
      });
    }

    setFieldBounds(bounds);

    // Draw QR code placeholder
    if (jsonConfig.qr && jsonConfig.qr.position) {
      try {
        const [qrX, qrY] = jsonConfig.qr.position.split(',').map(Number);
        const qrSize = parseInt(jsonConfig.qr.box_size) * 10;
        const isActive = activeField === 'qr';
        const isDraggingThis = dragging?.type === 'qr';
        
        if (!previewMode || dragMode) {
          ctx.strokeStyle = isDraggingThis ? '#f59e0b' : (isActive ? '#3b82f6' : '#22c55e');
          ctx.lineWidth = isDraggingThis ? 3 : 2;
          ctx.setLineDash([5, 5]);
          ctx.strokeRect(qrX, qrY, qrSize, qrSize);
          ctx.setLineDash([]);
          
          ctx.fillStyle = isDraggingThis ? '#f59e0b' : (isActive ? '#3b82f6' : '#22c55e');
          ctx.font = '14px Arial';
          ctx.fillText('QR Code', qrX + 5, qrY - 5);

          // Draw drag handle
          if (dragMode) {
            ctx.fillRect(qrX, qrY, 10, 10);
          }
        } else {
          ctx.fillStyle = '#000000';
          ctx.fillRect(qrX, qrY, qrSize, qrSize);
          ctx.fillStyle = '#ffffff';
          ctx.font = '12px Arial';
          ctx.fillText('QR', qrX + qrSize/2 - 10, qrY + qrSize/2 + 5);
        }
      } catch (error) {
        console.error('Error drawing QR code:', error);
      }
    }
  };

  const updateFieldProperty = (index, property, value) => {
    const updatedConfig = JSON.parse(JSON.stringify(jsonConfig));
    
    if (property === 'position') {
      updatedConfig.content[index].position = value;
    } else if (property === 'font_size') {
      updatedConfig.content[index].font_size = value;
    } else if (property === 'font_color') {
      updatedConfig.content[index].font_color = value;
    } else if (property === 'max_len') {
      updatedConfig.content[index].max_len = value;
    } else if (property === 'font_type') {
      updatedConfig.content[index].font_type = value;
    }
    
    setJsonConfig(updatedConfig);
  };

  const updateQRProperty = (property, value) => {
    const updatedConfig = JSON.parse(JSON.stringify(jsonConfig));
    
    if (property === 'position') {
      updatedConfig.qr.position = value;
    } else if (property === 'box_size') {
      updatedConfig.qr.box_size = value;
    } else if (property === 'border') {
      updatedConfig.qr.border = value;
    }
    
    setJsonConfig(updatedConfig);
  };

  const exportJSON = () => {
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
    const jsonString = JSON.stringify(jsonConfig, null, 2);
    navigator.clipboard.writeText(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">MakeMyPass Event Pass Editor</h1>
          <p className="text-gray-600">Design and configure your event passes with ease</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Configuration */}
          <div className="lg:col-span-1 space-y-6">
            {/* Upload Section */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Upload Ticket Design
              </h2>
              <label className="block">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-500 transition cursor-pointer">
                  <Upload className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <span className="text-sm text-gray-600">Click to upload image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>
              </label>
              {image && (
                <button
                  onClick={() => {
                    setImage(null);
                    setOrientation('');
                    setJsonConfig(null);
                    setTestData({});
                    setDragMode(false);
                  }}
                  className="mt-3 w-full px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition text-sm font-medium"
                >
                  Clear & Reset
                </button>
              )}
            </div>

            {/* Orientation Selection */}
            {image && !orientation && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Select Orientation</h2>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => setOrientation('horizontal')}
                    className="p-4 border-2 border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition"
                  >
                    <div className="w-full h-12 bg-gray-200 rounded mb-2"></div>
                    <span className="text-sm font-medium">Horizontal</span>
                  </button>
                  <button
                    onClick={() => setOrientation('vertical')}
                    className="p-4 border-2 border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition"
                  >
                    <div className="w-full h-24 bg-gray-200 rounded mb-2"></div>
                    <span className="text-sm font-medium">Vertical</span>
                  </button>
                </div>
              </div>
            )}

            {/* Test Data Input */}
            {jsonConfig && jsonConfig.content && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Test Data</h2>
                <div className="space-y-4">
                  {jsonConfig.content.map((field, index) => {
                    const key = field.text.replace(/[{}]/g, '');
                    const label = key.charAt(0).toUpperCase() + key.slice(1).replace('_', ' ');
                    return (
                      <div key={index}>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          {label}
                        </label>
                        <input
                          type="text"
                          value={testData[key] || ''}
                          onChange={(e) => setTestData({...testData, [key]: e.target.value})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder={`Enter ${label}`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Field Configuration */}
            {jsonConfig && jsonConfig.content && (
              <div className="bg-white rounded-xl shadow-lg p-6 max-h-[600px] overflow-y-auto">
                <h2 className="text-xl font-semibold mb-4">Field Configuration</h2>
                
                {/* QR Code Configuration */}
                {jsonConfig.qr && (
                  <div className={`p-4 rounded-lg border-2 mb-4 ${activeField === 'qr' ? 'border-green-500 bg-green-50' : 'border-gray-200'}`}>
                    <h3 className="font-semibold mb-3 text-gray-800 flex items-center gap-2">
                      <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs">QR Code</span>
                    </h3>
                    
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs text-gray-600">Position (x,y)</label>
                        <input
                          type="text"
                          value={jsonConfig.qr.position}
                          onChange={(e) => updateQRProperty('position', e.target.value)}
                          className="w-full px-2 py-1 text-sm border rounded"
                          placeholder="x,y"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-xs text-gray-600">Box Size</label>
                          <input
                            type="text"
                            value={jsonConfig.qr.box_size}
                            onChange={(e) => updateQRProperty('box_size', e.target.value)}
                            className="w-full px-2 py-1 text-sm border rounded"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-gray-600">Border</label>
                          <input
                            type="text"
                            value={jsonConfig.qr.border}
                            onChange={(e) => updateQRProperty('border', e.target.value)}
                            className="w-full px-2 py-1 text-sm border rounded"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Content Fields */}
                <div className="space-y-4">
                  {jsonConfig.content.map((field, index) => {
                    const key = field.text.replace(/[{}]/g, '');
                    const label = key.charAt(0).toUpperCase() + key.slice(1).replace('_', ' ');
                    const position = field.position || '0,0';
                    const [x, y] = position.split(',').map(Number);
                    
                    return (
                      <div key={index} className={`p-4 rounded-lg border-2 ${activeField === index ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
                        <h3 className="font-semibold mb-3 text-gray-800">{label}</h3>
                        
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-xs text-gray-600">X Position</label>
                              <input
                                type="number"
                                value={x}
                                onChange={(e) => updateFieldProperty(index, 'position', `${e.target.value},${y}`)}
                                className="w-full px-2 py-1 text-sm border rounded"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-600">Y Position</label>
                              <input
                                type="number"
                                value={y}
                                onChange={(e) => updateFieldProperty(index, 'position', `${x},${e.target.value}`)}
                                className="w-full px-2 py-1 text-sm border rounded"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-xs text-gray-600">Font Size</label>
                              <input
                                type="text"
                                value={field.font_size}
                                onChange={(e) => updateFieldProperty(index, 'font_size', e.target.value)}
                                className="w-full px-2 py-1 text-sm border rounded"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-600">Max Length</label>
                              <input
                                type="text"
                                value={field.max_len}
                                onChange={(e) => updateFieldProperty(index, 'max_len', e.target.value)}
                                className="w-full px-2 py-1 text-sm border rounded"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-xs text-gray-600">Font Color</label>
                            <input
                              type="text"
                              value={field.font_color}
                              onChange={(e) => updateFieldProperty(index, 'font_color', e.target.value)}
                              className="w-full px-2 py-1 text-sm border rounded"
                              placeholder="e.g., white, #FFFFFF"
                            />
                          </div>

                          <div>
                            <label className="text-xs text-gray-600">Font Type</label>
                            <input
                              type="text"
                              value={field.font_type}
                              onChange={(e) => updateFieldProperty(index, 'font_type', e.target.value)}
                              className="w-full px-2 py-1 text-sm border rounded"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Panel - Canvas Preview */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                <h2 className="text-xl font-semibold">Preview</h2>
                {jsonConfig && (
                  <div className="flex gap-2 flex-wrap">
                    <button
                      onClick={() => {
                        setDragMode(!dragMode);
                        if (dragMode) setActiveField(null);
                      }}
                      className={`px-4 py-2 rounded-lg font-medium transition flex items-center gap-2 ${
                        dragMode ? 'bg-orange-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      <Move className="w-4 h-4" />
                      {dragMode ? 'Drag Mode ON' : 'Drag Mode'}
                    </button>
                    <button
                      onClick={() => setPreviewMode(!previewMode)}
                      className={`px-4 py-2 rounded-lg font-medium transition flex items-center gap-2 ${
                        previewMode ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      <Eye className="w-4 h-4" />
                      {previewMode ? 'Edit Mode' : 'Preview'}
                    </button>
                    <button
                      onClick={copyJSON}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition flex items-center gap-2"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                    <button
                      onClick={exportJSON}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Export
                    </button>
                  </div>
                )}
              </div>

              <div className="border-2 border-gray-200 rounded-lg p-4 bg-gray-50 overflow-auto">
                {image ? (
                  <div className="flex justify-center">
                    <canvas
                      ref={canvasRef}
                      onMouseDown={handleCanvasMouseDown}
                      onMouseMove={handleCanvasMouseMove}
                      onMouseUp={handleCanvasMouseUp}
                      onMouseLeave={handleCanvasMouseUp}
                      className={`border border-gray-300 bg-white shadow-lg ${dragMode ? 'cursor-move' : 'cursor-default'}`}
                      style={{ maxWidth: '100%', height: 'auto' }}
                    />
                  </div>
                ) : (
                  <div className="text-center py-20 text-gray-400">
                    <Upload className="w-16 h-16 mx-auto mb-4" />
                    <p>Upload an image to get started</p>
                  </div>
                )}
              </div>

              {dragMode && (
                <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                  <p className="text-orange-800 text-sm font-medium">
                    <strong>Drag Mode Active:</strong> Click and drag any field or QR code to reposition it on the canvas. The position values will update automatically.
                  </p>
                </div>
              )}
            </div>

            {/* JSON Output */}
            {jsonConfig && (
              <div className="bg-white rounded-xl shadow-lg p-6 mt-6">
                <h2 className="text-xl font-semibold mb-4">JSON Configuration</h2>
                <pre className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-auto text-sm max-h-96">
                  {JSON.stringify(jsonConfig, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventPassEditor;

    