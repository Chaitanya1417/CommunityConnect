import EditNeedForm from '@/components/needs/edit-need-form';

export default function EditNeedPage({ params }: { params: { id: string } }) {
  return (
    <div className="container mx-auto max-w-3xl px-4 md:px-6 py-12">
      <div className="space-y-4 text-center mb-12">
        <h1 className="text-4xl font-headline tracking-tight">Edit Your Need</h1>
        <p className="text-muted-foreground">
          Update the details of your request below.
        </p>
      </div>
      <EditNeedForm needId={params.id} />
    </div>
  );
}
