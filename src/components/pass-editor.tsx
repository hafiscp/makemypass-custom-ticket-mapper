"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, Loader2, MousePointerClick, Palette, Trash2, Type, Upload } from "lucide-react";
import NextImage from "next/image";
import { useEffect, useState, useRef } from "react";
import { useForm } from "react-hook-form";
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
import placeholderImages from "@/lib/placeholder-images.json";

const elementConfigSchema = z.object({
  x: z.coerce.number(),
  y: z.coerce.number(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color"),
  fontSize: z.coerce.number().min(1),
  fontWeight: z.string(),
});

const formSchema = z.object({
  orientation: z.enum(['vertical', 'horizontal']),
  previewName: z.string().min(1, 'Name is required.'),
  previewTicketCode: z.string().min(1, 'Ticket code is required.'),
  config: z.object({
    name: elementConfigSchema,
    ticketCode: elementConfigSchema,
  }),
});

type FormValues = z.infer<typeof formSchema>;

const verticalDefaultConfig: FormValues['config'] = {
  name: { x: 40, y: 250, color: "#000000", fontSize: 24, fontWeight: "bold" },
  ticketCode: { x: 40, y: 300, color: "#333333", fontSize: 18, fontWeight: "normal" }
};

const horizontalDefaultConfig: FormValues['config'] = {
  name: { x: 50, y: 100, color: "#000000", fontSize: 24, fontWeight: "bold" },
  ticketCode: { x: 50, y: 150, color: "#333333", fontSize: 18, fontWeight: "normal" }
};

export function PassEditor() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(placeholderImages.placeholderImages[0].imageUrl);
  const [imageDimensions, setImageDimensions] = useState({ width: 400, height: 600 });
  const [jsonOutput, setJsonOutput] = useState("");
  const [pickingFor, setPickingFor] = useState<keyof FormValues['config'] | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      orientation: 'vertical',
      previewName: "John Doe",
      previewTicketCode: "TKT-12345-ABC",
      config: verticalDefaultConfig,
    },
  });

  const watchedConfig = form.watch('config');
  const watchedOrientation = form.watch('orientation');

  useEffect(() => {
    setJsonOutput(JSON.stringify(watchedConfig, null, 2));
  }, [watchedConfig]);

  useEffect(() => {
    form.reset({
      ...form.getValues(),
      config: watchedOrientation === 'vertical' ? verticalDefaultConfig : horizontalDefaultConfig,
    });
    const newDims = watchedOrientation === 'vertical' ? { width: 400, height: 600 } : { width: 800, height: 400 };
    setImageDimensions(newDims);
    setUploadedImage(
      watchedOrientation === 'vertical'
        ? 'https://picsum.photos/seed/passforge1/400/600'
        : 'https://picsum.photos/seed/passforge2/800/400'
    );
  }, [watchedOrientation]);


  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new window.Image();
        img.onload = () => {
          setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
          setUploadedImage(e.target?.result as string);
          toast({ title: "Image uploaded successfully!" });
        };
        img.onerror = () => {
          toast({ variant: "destructive", title: "Error", description: "Could not load image." });
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handlePreviewClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!pickingFor) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(e.clientX - rect.left);
    const y = Math.round(e.clientY - rect.top);

    form.setValue(`config.${pickingFor}.x`, x);
    form.setValue(`config.${pickingFor}.y`, y, { shouldValidate: true, shouldDirty: true });

    toast({
      title: `Position Updated for ${pickingFor}`,
      description: `Set to X: ${x}, Y: ${y}`,
    });

    setPickingFor(null);
  };

  const copyJsonToClipboard = () => {
    navigator.clipboard.writeText(jsonOutput)
      .then(() => toast({ title: "JSON copied to clipboard!" }))
      .catch(() => toast({ variant: "destructive", title: "Failed to copy JSON." }));
  };

  const formValues = form.watch();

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
                  setUploadedImage(placeholderImages.placeholderImages[0].imageUrl);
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
              <FormField
                control={form.control}
                name="previewName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl><Input placeholder="e.g., Jane Smith" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="previewTicketCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ticket Code</FormLabel>
                    <FormControl><Input placeholder="e.g., EVT-98765-XYZ" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-6">
          <Card className={cn("sticky top-8 transition-all duration-300", pickingFor && "ring-2 ring-primary ring-offset-4 ring-offset-background")}>
            <CardHeader>
              <CardTitle>Live Preview</CardTitle>
              <CardDescription>
                {pickingFor ? `Click on the pass to set position for "${pickingFor}"` : "A real-time preview of your event pass."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                className={cn(
                  "relative mx-auto bg-muted/50 rounded-lg overflow-hidden shadow-lg",
                  pickingFor ? "cursor-crosshair" : "cursor-default"
                )}
                style={{
                  width: imageDimensions.width,
                  maxWidth: '100%',
                  aspectRatio: `${imageDimensions.width} / ${imageDimensions.height}`,
                }}
                onClick={handlePreviewClick}
              >
                {uploadedImage ? (
                  <>
                    <NextImage
                      src={uploadedImage}
                      alt="Event Pass Preview"
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-contain"
                      data-ai-hint="event ticket"
                    />
                    {Object.entries(formValues.config).map(([key, value]) => {
                      const text = key === 'name' ? formValues.previewName : formValues.previewTicketCode;
                      return (
                        <span
                          key={key}
                          className="absolute whitespace-nowrap transition-all duration-200"
                           style={{
                            top: `${value.y}px`,
                            left: `${value.x}px`,
                            color: value.color,
                            fontSize: `${value.fontSize}px`,
                            fontWeight: value.fontWeight,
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
              <Accordion type="multiple" defaultValue={['name', 'ticketCode']} className="w-full">
                {Object.keys(formValues.config).map((key) => {
                  const typedKey = key as keyof FormValues['config'];
                  return (
                    <AccordionItem value={key} key={key}>
                      <AccordionTrigger className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</AccordionTrigger>
                      <AccordionContent className="space-y-4 pt-2">
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name={`config.${typedKey}.x`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>X Position</FormLabel>
                                <FormControl><Input type="number" {...field} onFocus={() => setPickingFor(typedKey)} /></FormControl>
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`config.${typedKey}.y`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Y Position</FormLabel>
                                <FormControl><Input type="number" {...field} onFocus={() => setPickingFor(typedKey)} /></FormControl>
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
                            name={`config.${typedKey}.fontSize`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Font Size (px)</FormLabel>
                                <FormControl><Input type="number" {...field} /></FormControl>
                              </FormItem>
                            )}
                          />
                        <FormField
                          control={form.control}
                          name={`config.${typedKey}.color`}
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
