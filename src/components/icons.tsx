import { Handshake } from 'lucide-react';
import type { SVGProps } from 'react';

export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <div className="flex items-center justify-center" {...props}>
      <Handshake className="h-6 w-6 text-primary-foreground" />
    </div>
  );
}
