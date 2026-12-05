import { Button } from '@deepseek-ai/dsh-client-ui-primitives';
export const Btn = ({ children, primary = false, ...props }) => (
  <Button
    type="button"
    variant={primary ? 'primary' : 'outline'}
    size="sm"
    {...props}
  >
    {children}
  </Button>
);
