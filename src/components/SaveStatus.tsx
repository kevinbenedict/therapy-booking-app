import { CircleCheck } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { id } from '../i18n/id';

export type SaveState = 'idle' | 'saving' | 'saved' | 'failed';

export function SaveStatus({ state }: { state: SaveState }) {
  if (state === 'saved') {
    return (
      <Alert role="status">
        <CircleCheck aria-hidden="true" />
        <AlertDescription>{id.common.saved}</AlertDescription>
      </Alert>
    );
  }
  if (state === 'failed') {
    return (
      <Alert variant="destructive">
        <AlertDescription>{id.common.error}</AlertDescription>
      </Alert>
    );
  }
  return null;
}
