import React from 'react';
import { Button } from '@epcs/ui-react';
import { Loader2 } from 'lucide-react';

type Props = React.ComponentProps<typeof Button> & {
  loading?: boolean;
};

const LoadingButton: React.FC<Props> = ({ loading, disabled, children, className, ...rest }) => {
  const isDisabled = disabled || !!loading;
  return (
    <Button
      {...rest as any}
      disabled={isDisabled}
      isLoading={loading}
      className={className}
      aria-busy={loading ? true : undefined}
    >
      {loading ? (
        <span className="inline-flex items-center gap-2">
          <Loader2 className="animate-spin h-4 w-4" />
          <span>{children}</span>
        </span>
      ) : (
        children
      )}
    </Button>
  );
};

export default LoadingButton;

