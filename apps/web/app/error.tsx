'use client';
import { useEffect } from 'react';
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { if (process.env.NODE_ENV === 'development') console.error(error); }, [error]);
  return <main className="error-state" role="alert"><p className="eyebrow">A small interruption</p><h1>Leo needs another moment.</h1><p>Something did not load correctly. Try again, or return to the home page.</p><div className="error-actions"><button className="button dark" onClick={() => reset()}>Try again</button><a className="button" href="/">Back to home</a></div></main>;
}
