import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { id } from '../../i18n/id';
import { signOut } from './api';

export function LogoutButton() {
  return (
    <Button variant="outline" className="w-fit" onClick={() => void signOut()}>
      <LogOut aria-hidden="true" />
      {id.auth.logout}
    </Button>
  );
}
