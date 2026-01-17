import SubmitNeedForm from '@/components/needs/submit-need-form';

export default function SubmitNeedPage() {
  return (
    <div className="container mx-auto max-w-3xl px-4 md:px-6 py-12">
      <div className="space-y-4 text-center mb-12">
        <h1 className="text-4xl font-headline tracking-tight">Post a New Need</h1>
        <p className="text-muted-foreground">
          Let the community know what you need. Our AI will help categorize your request.
        </p>
      </div>
      <SubmitNeedForm />
    </div>
  );
}
