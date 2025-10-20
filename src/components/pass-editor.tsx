
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, Loader2, MousePointerClick, QrCode, Trash2, Upload } from "lucide-react";
import NextImage from "next/image";
import { useEffect, useState, useRef } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import * as z from "zod";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const qrConfigSchema = z.object({
  x: z.coerce.number(),
  y: z.coerce.number(),
  size: z.coerce.number().min(1),
});

const contentItemSchema = z.object({
  id: z.string(),
  text: z.string(),
  x: z.coerce.number(),
  y: z.coerce.number(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color"),
  fontSize: z.coerce.number().min(1),
  fontWeight: z.string(),
  fontFamily: z.string(),
  maxLength: z.coerce.number().optional(),
  maxLines: z.coerce.number().optional(),
});


const formSchema = z.object({
  orientation: z.enum(['vertical', 'horizontal']),
  previewData: z.record(z.string()),
  qr: qrConfigSchema,
  content: z.array(contentItemSchema),
});

type FormValues = z.infer<typeof formSchema>;
type ContentItem = z.infer<typeof contentItemSchema>;


const verticalDefaultConfig: Omit<FormValues, 'orientation'> = {
  previewData: {
    name: "John Doe",
    ticket_code: "TKT-12345-ABC",
  },
  qr: { x: 595, y: 1323, size: 121 }, // box_size 11 * 11
  content: [
    { id: 'name', text: "{{name}}", x: 228, y: 1360, color: "#ffffff", fontSize: 43, fontWeight: "500", fontFamily: 'Gilroy', maxLength: 16, maxLines: 2 },
    { id: 'ticket_code', text: "{{ticket_code}}", x: 228, y: 1515, color: "#ffffff", fontSize: 43, fontWeight: "500", fontFamily: 'Gilroy', maxLength: 12, maxLines: 2 },
  ]
};

const horizontalDefaultConfig: Omit<FormValues, 'orientation'> = {
  previewData: {
    name: "John Doe",
    ticket_code: "TKT-12345-ABC",
  },
  qr: { x: 222, y: 561, size: 121 }, // box_size 11 * 11
  content: [
    { id: 'name', text: "{{name}}", x: 606, y: 645, color: "#ffffff", fontSize: 45, fontWeight: "500", fontFamily: 'Gilroy', maxLength: 51, maxLines: 2 },
    { id: 'ticket_code', text: "{{ticket_code}}", x: 606, y: 793, color: "#ffffff", fontSize: 45, fontWeight: "500", fontFamily: 'Gilroy', maxLength: 51, maxLines: 2 },
  ]
};

const initialVerticalImage = 'https://picsum.photos/seed/passforge1/400/600';
const initialHorizontalImage = 'https://picsum.photos/seed/passforge2/800/400';

export function PassEditor() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(initialVerticalImage);
  const [imageDimensions, setImageDimensions] = useState({ width: 400, height: 600 });
  const [jsonOutput, setJsonOutput] = useState("");
  const [pickingFor, setPickingFor] = useState<{type: 'qr' | 'content', index?: number} | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      orientation: 'vertical',
      ...verticalDefaultConfig,
    },
  });

  const { fields: contentFields, append: appendContent, remove: removeContent } = useFieldArray({
    control: form.control,
    name: "content",
  });

  const watchedFormValues = form.watch();
  const watchedOrientation = watchedFormValues.orientation;

  useEffect(() => {
    const { orientation, qr, content, ...rest } = watchedFormValues;
    const finalJson = {
      qr: {
        position: `${Math.round(qr.x)},${Math.round(qr.y)}`,
        box_size: Math.round(qr.size / 11).toString(),
        border: "1",
      },
      content: content.map(item => ({
        text: item.text,
        max_len: item.maxLength?.toString() || "20",
        position: `${Math.round(item.x)},${Math.round(item.y)}`,
        font_size: item.fontSize.toString(),
        font_type: `${item.fontFamily}-Medium.ttf`,
        max_lines: item.maxLines?.toString() || "1",
        font_color: item.color === '#ffffff' ? 'white' : item.color,
      })),
      file_path: "event/{event_id}/ticket_template/{file_name}",
    };
    setJsonOutput(JSON.stringify(finalJson, null, 2));
  }, [watchedFormValues]);

  useEffect(() => {
    const newConfig = watchedOrientation === 'vertical' ? verticalDefaultConfig : horizontalDefaultConfig;
    form.reset({
        ...form.getValues(),
        ...newConfig,
        orientation: watchedOrientation,
    });
    
    const newDims = watchedOrientation === 'vertical' ? { width: 400, height: 600 } : { width: 800, height: 400 };
    const newImage = watchedOrientation === 'vertical' ? initialVerticalImage : initialHorizontalImage;
    
    // Only reset image if it's one of the initial placeholders
    if (uploadedImage === initialVerticalImage || uploadedImage === initialHorizontalImage) {
        setImageDimensions(newDims);
        setUploadedImage(newImage);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchedOrientation]);


  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        const img = new window.Image();
        img.onload = () => {
          setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
          setUploadedImage(result);
          toast({ title: "Image uploaded successfully!" });
        };
        img.onerror = () => {
          toast({ variant: "destructive", title: "Error", description: "Could not load image." });
        };
        img.src = result;
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handlePreviewClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!pickingFor) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = imageDimensions.width / rect.width;
    const scaleY = imageDimensions.height / rect.height;

    const x = Math.round((e.clientX - rect.left) * scaleX);
    const y = Math.round((e.clientY - rect.top) * scaleY);

    if (pickingFor.type === 'qr') {
      form.setValue(`qr.x`, x);
      form.setValue(`qr.y`, y, { shouldValidate: true, shouldDirty: true });
    } else if (pickingFor.type === 'content' && pickingFor.index !== undefined) {
      form.setValue(`content.${pickingFor.index}.x`, x);
      form.setValue(`content.${pickingFor.index}.y`, y, { shouldValidate: true, shouldDirty: true });
    }

    toast({
      title: `Position Updated for ${pickingFor.type}`,
      description: `Set to X: ${x}, Y: ${y}`,
    });

    setPickingFor(null);
  };

  const copyJsonToClipboard = () => {
    navigator.clipboard.writeText(jsonOutput)
      .then(() => toast({ title: "JSON copied to clipboard!" }))
      .catch(() => toast({ variant: "destructive", title: "Failed to copy JSON." }));
  };

  const getPickingForLabel = () => {
    if (!pickingFor) return "A real-time preview of your event pass.";
    if (pickingFor.type === 'qr') return 'Click on the pass to set position for "QR Code"';
    if (pickingFor.type === 'content' && pickingFor.index !== undefined) {
      const fieldName = watchedFormValues.content[pickingFor.index]?.text.replace(/{{|}}/g, "") || `Element ${pickingFor.index + 1}`;
      return `Click on the pass to set position for "${fieldName}"`;
    }
    return "Click on the pass to set position.";
  }

  return (
    <Form {...form}>
      <form className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-3 flex flex-col gap-8">
          <Card>
            <CardHeader>
              <CardTitle>1. Configuration</CardTitle>
              <CardDescription>Start by setting up your pass design.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Upload Design</Label>
                <Input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageUpload} />
                <Button variant="outline" className="w-full" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="mr-2" /> Upload Image
                </Button>
                 <Button variant="ghost" size="sm" className="w-full text-destructive hover:text-destructive" onClick={() => {
                  setUploadedImage(initialVerticalImage);
                  setImageDimensions({width: 400, height: 600});
                  form.setValue('orientation', 'vertical');
                 }}>
                  <Trash2 className="mr-2 h-4 w-4" /> Reset Image
                </Button>
              </div>
              <FormField
                control={form.control}
                name="orientation"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>Orientation</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex space-x-4"
                      >
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl><RadioGroupItem value="vertical" /></FormControl>
                          <FormLabel className="font-normal">Vertical</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl><RadioGroupItem value="horizontal" /></FormControl>
                          <FormLabel className="font-normal">Horizontal</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>2. Preview Data</CardTitle>
              <CardDescription>Enter sample data to see on the pass.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.keys(watchedFormValues.previewData).map((key) => (
                 <FormField
                    key={key}
                    control={form.control}
                    name={`previewData.${key}`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="capitalize">{key.replace('_', ' ')}</FormLabel>
                        <FormControl><Input placeholder={`e.g., Sample ${key}`} {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-6">
          <Card className={cn("sticky top-8 transition-all duration-300", pickingFor && "ring-2 ring-primary ring-offset-4 ring-offset-background")}>
            <CardHeader>
              <CardTitle>Live Preview</CardTitle>
              <CardDescription>
                {getPickingForLabel()}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                className={cn(
                  "relative mx-auto bg-muted/50 rounded-lg overflow-hidden shadow-lg",
                  pickingFor ? "cursor-crosshair" : "cursor-default"
                )}
                style={{
                  width: '100%',
                  maxWidth: `${imageDimensions.width}px`,
                  aspectRatio: `${imageDimensions.width} / ${imageDimensions.height}`,
                }}
                onClick={handlePreviewClick}
              >
                {uploadedImage ? (
                  <>
                    <NextImage
                      src={uploadedImage}
                      alt="Event Pass Preview"
                      width={imageDimensions.width}
                      height={imageDimensions.height}
                      className="object-contain w-full h-full"
                      data-ai-hint="event ticket"
                    />
                     <div
                        className="absolute flex items-center justify-center bg-white p-px"
                        style={{
                          top: `${(watchedFormValues.qr.y / imageDimensions.height) * 100}%`,
                          left: `${(watchedFormValues.qr.x / imageDimensions.width) * 100}%`,
                          width: `${(watchedFormValues.qr.size / imageDimensions.width) * 100}%`,
                          height: 0,
                          paddingBottom: `${(watchedFormValues.qr.size / imageDimensions.width) * 100}%`,
                          transform: 'translate(-50%, -50%)',
                        }}
                      >
                        <QrCode className="absolute top-0 left-0 w-full h-full text-black" />
                      </div>
                    {contentFields.map((item, index) => {
                      const textKey = item.text.replace(/{{|}}/g, "");
                      const text = watchedFormValues.previewData[textKey] || item.text;
                      return (
                        <span
                          key={item.id}
                          className="absolute whitespace-nowrap transition-all duration-200"
                           style={{
                            top: `${(item.y / imageDimensions.height) * 100}%`,
                            left: `${(item.x / imageDimensions.width) * 100}%`,
                            color: item.color,
                            fontSize: `${item.fontSize}px`,
                            fontWeight: item.fontWeight,
                            fontFamily: item.fontFamily,
                            transform: 'translate(-50%, -50%)',
                            textShadow: '0 1px 3px rgba(0,0,0,0.1)',
                          }}
                        >
                          {text}
                        </span>
                      );
                    })}
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Loader2 className="animate-spin text-muted-foreground" />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-3 flex flex-col gap-8">
          <Card>
            <CardHeader>
              <CardTitle>3. Element Configuration</CardTitle>
              <CardDescription>Fine-tune each dynamic element.</CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="multiple" defaultValue={['qr', ...contentFields.map(f => f.id)]} className="w-full">
                <AccordionItem value="qr">
                   <AccordionTrigger>QR Code</AccordionTrigger>
                   <AccordionContent className="space-y-4 pt-2">
                     <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="qr.x"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>X Position</FormLabel>
                              <FormControl><Input type="number" {...field} onFocus={() => setPickingFor({type: 'qr'})} /></FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="qr.y"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Y Position</FormLabel>
                              <FormControl><Input type="number" {...field} onFocus={() => setPickingFor({type: 'qr'})} /></FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormDescription className="flex items-center gap-2 text-xs">
                        <MousePointerClick className="h-4 w-4" />
                        Focus a field and click the preview to set position.
                      </FormDescription>
                      <Separator />
                      <FormField
                          control={form.control}
                          name="qr.size"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Size (px)</FormLabel>
                              <FormControl><Input type="number" {...field} /></FormControl>
                            </FormItem>
                          )}
                        />
                   </AccordionContent>
                </AccordionItem>
                {contentFields.map((item, index) => {
                  return (
                    <AccordionItem value={item.id} key={item.id}>
                      <AccordionTrigger className="capitalize">{item.text.replace(/{{|}}/g, '').replace(/_/g, ' ')}</AccordionTrigger>
                      <AccordionContent className="space-y-4 pt-2">
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name={`content.${index}.x`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>X Position</FormLabel>
                                <FormControl><Input type="number" {...field} onFocus={() => setPickingFor({type: 'content', index})} /></FormControl>
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`content.${index}.y`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Y Position</FormLabel>
                                <FormControl><Input type="number" {...field} onFocus={() => setPickingFor({type: 'content', index})} /></FormControl>
                              </FormItem>
                            )}
                          />
                        </div>
                        <FormDescription className="flex items-center gap-2 text-xs">
                          <MousePointerClick className="h-4 w-4" />
                           Focus a field and click the preview to set position.
                        </FormDescription>
                        <Separator />
                        <FormField
                            control={form.control}
                            name={`content.${index}.fontSize`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Font Size (px)</FormLabel>
                                <FormControl><Input type="number" {...field} /></FormControl>
                              </FormItem>
                            )}
                          />
                        <FormField
                          control={form.control}
                          name={`content.${index}.color`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Color</FormLabel>
                              <div className="flex items-center gap-2">
                                <FormControl>
                                  <Input type="color" className="p-1 h-10 w-14" {...field} />
                                </FormControl>
                                <Input type="text" {...field} />
                              </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </AccordionContent>
                    </AccordionItem>
                  )
                })}
              </Accordion>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>4. Export JSON</CardTitle>
              <CardDescription>Copy the generated JSON for your event.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                readOnly
                value={jsonOutput}
                className="font-mono text-xs h-64 min-h-[10rem] bg-muted/50"
                aria-label="Generated JSON output"
              />
              <Button className="w-full" onClick={copyJsonToClipboard}>
                <Copy className="mr-2" /> Copy JSON
              </Button>
            </CardContent>
          </Card>
        </div>
      </form>
    </Form>
  );
}

    