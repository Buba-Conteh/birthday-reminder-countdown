import { format, isValid, parseISO } from 'date-fns';

export function safeParseDate(dateString: string | Date | undefined | null): Date | null {
  if (!dateString) return null;
  
  if (dateString instanceof Date) {
    return isValid(dateString) ? dateString : null;
  }

  try {
    const date = new Date(dateString);
    if (isValid(date)) return date;
    
    const parsed = parseISO(dateString);
    if (isValid(parsed)) return parsed;
    
    return null;
  } catch {
    return null;
  }
}

export function formatDateSafe(date: Date | string | null | undefined, formatString: string = 'PP'): string {
  const parsed = safeParseDate(date);
  if (!parsed) return 'Invalid Date';
  return format(parsed, formatString);
}
