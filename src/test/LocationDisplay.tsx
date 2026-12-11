import { useLocation } from 'react-router-dom';

// Test helper: shows where the router currently is.
export function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname + location.search}</div>;
}
