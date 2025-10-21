import EventPassEditor from '@/components/pass-editor';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'MMP Ticket Editor | Event Pass Editor',
  description: 'Craft and preview your event passes with ease. Upload your design, position your dynamic data, and export the configuration in seconds.',
}

export default function Home() {
  return (
    <main className="container mx-auto p-4 md:p-8 selection:bg-primary/20">
      <EventPassEditor />
    </main>
  );
}
