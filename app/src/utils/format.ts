import { AppLanguage } from '@/i18n/translations';
import { colors } from '@/theme/colors';
import { OrderStatus, PaymentStatus } from '@/types/models';

export function formatPrice(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const rounded = Math.round(safe);
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `ETB ${formatted}`;
}

export function formatDate(dateString: string): string {
  if (!dateString) return '';
  const normalized = dateString.replace(' ', 'T');
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    return dateString;
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getStatusColor(status: OrderStatus): {
  bg: string;
  text: string;
  border: string;
} {
  return colors.status[status] ?? colors.status.pending;
}

export function getStatusLabel(status: OrderStatus, lang: AppLanguage = 'en'): string {
  if (lang === 'am') {
    switch (status) {
      case 'pending':
        return 'በመጠባበቅ ላይ';
      case 'confirmed':
        return 'ተረጋግጧል';
      case 'shipped':
        return 'ተልኳል';
      case 'delivered':
        return 'ደርሷል';
      case 'cancelled':
        return 'ተሰርዟል';
      default:
        return status;
    }
  }
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'confirmed':
      return 'Confirmed';
    case 'shipped':
      return 'Shipped';
    case 'delivered':
      return 'Delivered';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status;
  }
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SZ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getPaymentStatusLabel(
  status?: PaymentStatus,
  lang: AppLanguage = 'en'
): string {
  if (lang === 'am') {
    switch (status) {
      case 'paid':
        return 'ተከፍሏል';
      case 'pending_verification':
        return 'ማረጋገጫ በመጠባበቅ ላይ';
      case 'refunded':
        return 'ተመላሽ ተደርጓል';
      case 'unpaid':
      default:
        return 'አልተከፈለም';
    }
  }
  switch (status) {
    case 'paid':
      return 'Paid';
    case 'pending_verification':
      return 'Pending Verification';
    case 'refunded':
      return 'Refunded';
    case 'unpaid':
    default:
      return 'Unpaid';
  }
}

export function getPaymentStatusColor(status?: PaymentStatus): {
  bg: string;
  text: string;
} {
  switch (status) {
    case 'paid':
      return { bg: colors.successSoft, text: colors.primary };
    case 'pending_verification':
      return { bg: colors.warningSoft, text: '#B87209' };
    case 'refunded':
      return { bg: colors.infoSoft, text: colors.info };
    case 'unpaid':
    default:
      return { bg: colors.dangerSoft, text: colors.danger };
  }
}
