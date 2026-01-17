import type { Need } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Badge } from '../ui/badge';
import HelpButton from '../chat/help-button';

export default function NeedCard({ need }: { need: Need }) {
  return (
    <div className="p-1 max-w-sm bg-card text-card-foreground">
      <div className="flex items-start gap-4 mb-4">
        {need.author?.photoURL && (
          <Avatar>
            <AvatarImage src={need.author.photoURL} alt={need.author.name} />
            <AvatarFallback>{need.author.name?.charAt(0)}</AvatarFallback>
          </Avatar>
        )}
        <div>
          <h3 className="font-bold text-lg text-foreground">{need.title}</h3>
          <p className="text-sm text-muted-foreground">{need.author?.name || 'Anonymous'}</p>
        </div>
      </div>
      <p className="text-sm mb-4">{need.description}</p>
      <div className="flex items-center justify-between mb-4">
        <Badge variant="secondary" className="capitalize">{need.category}</Badge>
        {need.isEmergency && <Badge variant="destructive">Emergency</Badge>}
      </div>
      <HelpButton need={need} />
    </div>
  );
}
