import { useState } from 'react';
import Papa from 'papaparse';

export function useFileParser() {
  const [headers, setHeaders] = useState<string[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const extractHeaders = (file: File) => {
    setIsParsing(true);
    setError(null);
    Papa.parse(file, {
      preview: 1, // Only parse the first row to determine schema
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.meta && results.meta.fields) {
          setHeaders(results.meta.fields);
        } else {
          setError("Could not extract headers. Ensure it's a valid CSV with a header row.");
        }
        setIsParsing(false);
      },
      error: (err: Error) => {
        setError(err.message);
        setIsParsing(false);
      }
    });
  };

  return { headers, isParsing, error, extractHeaders };
}
