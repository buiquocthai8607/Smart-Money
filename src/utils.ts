export function formatCurrency(amount: number, currency?: string): string {
  const unit = currency ?? 'VND';
  if (unit === 'VND') {
    const formatted = new Intl.NumberFormat('vi-VN').format(Math.round(amount));
    return `${formatted} ₫`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: unit,
  }).format(amount);
}

export function truncateText(text: string, maxLength: number): string {
  if (maxLength <= 0) {
    return '';
  }
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength)}...`;
}

export function validateEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function debounce<TArgs extends unknown[]>(
  fn: (...args: TArgs) => void,
  delay: number,
): (...args: TArgs) => void {
  let timerId: ReturnType<typeof setTimeout> | undefined;

  return (...args: TArgs): void => {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
    timerId = setTimeout(() => {
      fn(...args);
    }, delay);
  };
}
