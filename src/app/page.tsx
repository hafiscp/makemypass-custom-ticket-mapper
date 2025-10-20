import { PassEditor } from '@/components/pass-editor';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'PassForge | Event Pass Editor',
  description: 'Craft and preview your event passes with ease. Upload your design, position your dynamic data, and export the configuration in seconds.',
}

export default function Home() {
  return (
    <main className="container mx-auto p-4 md:p-8 selection:bg-primary/20">
      <div className="flex flex-col items-center space-y-2 mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-primary font-headline animate-fade-in-down">PassForge</h1>
        <p className="text-lg text-muted-foreground max-w-2xl animate-fade-in-up">
          Craft and preview your event passes with ease. Upload a design, position dynamic data, and instantly export the JSON configuration.
        </p>
      </div>
      <PassEditor />
    </main>
  );
}
